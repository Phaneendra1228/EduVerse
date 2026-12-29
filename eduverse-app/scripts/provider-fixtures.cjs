if(process.env.BREVO_API_KEY==="fixture"&&process.env.MONGODB_URI==="mongodb://127.0.0.1:27687/educheck"){
 const original=global.fetch;
 global.fetch=async (input,init)=>{
 const url=typeof input==="string"?input:input.url||String(input);
 if(url.startsWith("https://api.brevo.com/")){
 const body=JSON.parse(init?.body||await input.clone().text());
 const token=body.textContent.match(/reset=([a-f0-9]{64})/)[1];
 require("fs").writeFileSync(process.env.TEMP+"/edu-check/recovery-fixture.txt",token);
 return Response.json({messageId:"fixture"})
 }
 if(url.startsWith("https://ai-gateway.vercel.sh/"))return Response.json({choices:[{message:{content:"Fixture answer"}}]})
 if(url.startsWith("https://api.razorpay.com/"))return Response.json({id:"order_fixture"})
 return original(input,init)
 }
}
