param([switch]$Check)
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath (Split-Path $PSScriptRoot -Parent)
if ((Get-Content .vercel/project.json -Raw | ConvertFrom-Json).projectName -ne "eduverse-app") { throw "Wrong Vercel project" }
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$form = New-Object Windows.Forms.Form
$form.Text = "EduVerse | Provider setup"
$form.ClientSize = New-Object Drawing.Size(760,696)
$form.StartPosition = "CenterScreen"
$form.AutoScroll = $true
$form.Font = New-Object Drawing.Font("Segoe UI",10)
$form.BackColor = [Drawing.Color]::White
$inputs = @{}
$base = "https://eduverse-app-ochre.vercel.app"
function Add-SetupControl($kind,$text,$x,$y,$w,$h) {
 $item = New-Object "Windows.Forms.$kind"
 $item.Text=$text
 $item.SetBounds($x,$y,$w,$h)
 $form.Controls.Add($item)
 return $item
}
function Add-SetupGroup($title,$address,$hint,$fields,$y){
 $link = Add-SetupControl LinkLabel $title 18 $y 715 23
 $link.Tag=$address
 $link.Add_LinkClicked({param($sender,$eventArgs) Start-Process -FilePath $sender.Tag})
 $info = Add-SetupControl TextBox $hint 18 ($y+24) 712 25
 $info.ReadOnly=$true
 $info.BorderStyle="None"
 $info.BackColor=[Drawing.Color]::White
 $i=0
 foreach($field in $fields){
  $offset = 18 + ($i * 239)
  $null=Add-SetupControl Label $field $offset ($y+49) 237 21
  $box=Add-SetupControl TextBox "" $offset ($y+71) 231 26
  $box.UseSystemPasswordChar=$true
  $inputs[$field]=$box
  $i++
 }
}
$null=Add-SetupControl Label "Choose any service. Blank groups are skipped. Links open the provider in your browser." 18 10 721 26
Add-SetupGroup "1   Google Cloud   /   Web application OAuth client" "https://console.cloud.google.com/auth/clients" "$base/api/auth/callback/google" @("GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET") 41
Add-SetupGroup "2   GitHub   /   New OAuth App" "https://github.com/settings/applications/new" "$base/api/auth/callback/github" @("GITHUB_ID","GITHUB_SECRET") 146
Add-SetupGroup "3   Razorpay   /   Test keys only. Webhook secret optional." "https://dashboard.razorpay.com/app/website-app-settings/api-keys" "$base/api/payments/webhook" @("RAZORPAY_KEY_ID","RAZORPAY_KEY_SECRET","RAZORPAY_WEBHOOK_SECRET") 251
Add-SetupGroup "4   Brevo   /   Password reset email" "https://app.brevo.com/settings/keys/api" "Use an API key and an email address verified in Brevo under Senders." @("BREVO_API_KEY","RESET_FROM_EMAIL") 356
Add-SetupGroup "5   Google AI Studio   /   Gemini cloud tutor" "https://aistudio.google.com/apikey" "Choose an eligible free-tier project without billing. Student prompts go to Google." @("GEMINI_API_KEY") 461
$status=Add-SetupControl Label "Save updates Vercel production secrets and redeploys EduVerse. No keys are saved to disk by this form." 18 574 710 50
$save=Add-SetupControl Button "Save to Vercel and redeploy" 18 633 320 42
$close=Add-SetupControl Button "Close" 610 633 118 42
$close.Add_Click({$form.Close()})
$save.Add_Click({
 $save.Enabled=$false
 try{
  $values=@{}
  foreach($field in $inputs.Keys){
   $v=$inputs[$field].Text.Trim()
   if($v){if($v -match '\s'){throw "Remove spaces from $field"};$values[$field]=$v}
  }
  if(!$values.Count){throw "Enter credentials for at least one service."}
  foreach($pair in @("GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET","GITHUB_ID GITHUB_SECRET","BREVO_API_KEY RESET_FROM_EMAIL","RAZORPAY_KEY_ID RAZORPAY_KEY_SECRET")){
   $names=$pair.Split(" ")
   if($values.ContainsKey($names[0]) -xor $values.ContainsKey($names[1])){throw "Enter both $pair"}
  }
  if($values.RAZORPAY_KEY_ID -and !$values.RAZORPAY_KEY_ID.StartsWith("rzp_test_")){throw "Only Razorpay test keys are accepted."}
  if($values.RESET_FROM_EMAIL -and $values.RESET_FROM_EMAIL -notmatch '^[^@]+@[^@]+\.[^@]+$'){throw "Enter a valid verified sender address."}
  foreach($field in $values.Keys){
    $status.Text="Updating $field in Vercel production..."
    $form.Refresh()
    $info = [Diagnostics.ProcessStartInfo]::new("cmd.exe","/d /c npx.cmd --yes vercel env add $field --environment production --force --sensitive --yes")
    $info.UseShellExecute=$false
    $info.CreateNoWindow=$true
    $info.RedirectStandardInput=$true
    $p=[Diagnostics.Process]::Start($info)
    try {
      $p.StandardInput.Write([string]$values[$field])
      $p.StandardInput.Close()
      $p.WaitForExit()
      if($p.ExitCode -ne 0){throw "Unable to update $field. Check Vercel sign-in and retry."}
    } finally { $p.Dispose() }
  }
  $status.Text="Deploying EduVerse. Allow two minutes."
  $form.Refresh()
  npx.cmd --yes vercel redeploy $base --environment production *> $null
  if($LASTEXITCODE -ne 0){throw "Credentials uploaded. Deployment failed. Check the Vercel deployment log."}
  foreach($field in $inputs.Keys){$inputs[$field].Clear()}
  $status.Text="Deployed. Check your configured services on EduVerse."
 }catch{$status.Text=$_.Exception.Message}
 finally{$values=$null;$save.Enabled=$true}
})
if($Check){Write-Output ("Configured fields: "+$inputs.Count);$form.Dispose();return}
[void]$form.ShowDialog()
$form.Dispose()
