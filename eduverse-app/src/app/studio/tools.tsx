"use client";
import { preferences } from "@/lib/preferences";
import { useEffect, useState, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { MLCEngine } from "@mlc-ai/web-llm";

export function Coach({
  track,
  interview,
  earn,
}: {
  track: string[];
  interview: boolean;
  earn: () => void;
}) {
  const [question, next] = useState(0);
  const [input, set] = useState("");
  const [reply, show] = useState("");
  const [busy, wait] = useState(false);
  const [ready, enable] = useState(false);
  const engine = useRef<MLCEngine | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      engine.current?.interruptGenerate();
      void engine.current?.unload();
    };
  }, []);
  const prompts = [
    track[5],
    "Describe a project where you overcame a setback.",
    "How would you explain a technical decision to a teammate?",
  ];
  async function start() {
    wait(true);
    try {
      if (!("gpu" in navigator)) throw Error();
      const { CreateMLCEngine } = await import("@mlc-ai/web-llm");
      const model = await CreateMLCEngine("Qwen2.5-0.5B-Instruct-q4f16_1-MLC", {
        initProgressCallback: (r) => show(r.text),
      });
      if (!mounted.current) {
        await model.unload();
        return;
      }
      engine.current = model;
      enable(true);
      show("Local model ready.");
    } catch {
      show(
        "Local AI could not start. Use a WebGPU browser with shader-f16 support and allow model downloads, or use guided practice.",
      );
    } finally {
      wait(false);
    }
  }
  async function send() {
    wait(true);
    show("Preparing your feedback…");
    try {
      if (engine.current) {
        const result = await engine.current.chat.completions.create({
          messages: [
            {
              role: "system",
              content:
                "You are a " +
                track[0] +
                " coach. " +
                (interview
                  ? "Review this interview answer. Give one strength, one improvement and a follow-up question."
                  : "Explain the concept with a short example and one practice question."),
            },
            {
              role: "user",
              content: interview
                ? prompts[question] + " My answer: " + input
                : input,
            },
          ],
          max_tokens: 240,
          stream: true,
        });
        let response = "";
        for await (const part of result) {
          if (!mounted.current) return;
          response += part.choices[0]?.delta.content || "";
          if (response) show(response);
        }
        if (!response) show("Try rephrasing.");
      } else if (interview) {
        show(
          "Practice checklist · " +
            [
              track[6],
              "Describe the situation, your action and the result.",
              "State the trade-off and explain why your choice fits the team.",
            ][question] +
            (/\d/.test(input)
              ? " Explain what your numbers measure."
              : " Include a measurable outcome if possible.") +
            (input.trim().split(/\s+/).length < 20
              ? " Add a concrete example."
              : ""),
        );
      } else {
        const task =
          track.slice(1, 5).find((t) =>
            input
              .toLowerCase()
              .split(/\s+/)
              .some(
                (word) => word.length > 3 && t.toLowerCase().includes(word),
              ),
          ) || track[1];
        show(
          "Guided exercise · " +
            task +
            ". Write down the expected result, try it with a small example, then change one input and explain what changed.",
        );
      }
      if (interview) earn();
    } catch {
      show("Model interrupted. Try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <h2>{interview ? "Mock interview" : "Personal tutor"}</h2>
      <p>
        {ready
          ? "On-device AI · Check generated answers for accuracy."
          : "Guided practice is active. Optional AI runs in this tab using WebGPU. The first download is several hundred MB."}
      </p>
      {!ready && (
        <button disabled={busy} onClick={start}>
          Download & enable local AI
        </button>
      )}
      <h3>
        {interview
          ? question + 1 + " / 3 · " + prompts[question]
          : "What would you like to understand?"}
      </h3>
      <textarea
        value={input}
        onChange={(e) => set(e.target.value)}
        placeholder={
          interview
            ? "Your answer…"
            : "Ask about " + track[1].toLowerCase() + "…"
        }
      />
      <button disabled={busy || !input.trim()} onClick={send}>
        {interview
          ? "Review answer"
          : ready
            ? "Ask tutor"
            : "Get guided exercise"}
      </button>
      {interview && (
        <button
          disabled={busy}
          onClick={() => {
            next((question + 1) % 3);
            set("");
            show("");
          }}
        >
          Next question
        </button>
      )}
      {ready && busy && (
        <button onClick={() => engine.current?.interruptGenerate()}>
          Stop response
        </button>
      )}
      <pre aria-live="polite">{reply}</pre>
    </>
  );
}

const starter =
  "const scores = [8, 12, 16];\nconst total = scores.reduce((sum, n) => sum + n, 0);\nconsole.log(total);";
export function Playground({ earn }: { earn: () => void }) {
  const [code, set] = useState(starter);
  const [output, show] = useState("");
  const [source, run] = useState("");
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (!source) return;
    const stop = setTimeout(() => {
      run("");
      show("Execution timed out.");
    }, 3000);
    function receive(e: MessageEvent) {
      if (
        e.source !== frame.current?.contentWindow ||
        typeof e.data !== "string"
      )
        return;
      clearTimeout(stop);
      show(e.data.slice(0, 5000));
      run("");
      if (e.data === "12") earn();
    }
    window.addEventListener("message", receive);
    return () => {
      clearTimeout(stop);
      window.removeEventListener("message", receive);
    };
  }, [source, earn]);
  return (
    <>
      <h2>JavaScript playground</h2>
      <p>
        Challenge · Change the program to print the average score, 12. Run only
        code you trust.
      </p>
      <textarea
        aria-label="JavaScript"
        spellCheck={false}
        value={code}
        onChange={(e) => set(e.target.value)}
      />
      <button
        disabled={!!source}
        onClick={() => {
          const script =
            "const lines=[];console.log=(...args)=>{if(lines.length<100)lines.push(args.join(' '))};try{" +
            code +
            "\npostMessage(lines.join('\\n')||'No output')}catch(e){postMessage(e.message)}";
          run(
            `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:"><script>const w=new Worker(URL.createObjectURL(new Blob([decodeURIComponent('${encodeURIComponent(script).replaceAll("'", "%27")}')],{type:'text/javascript'})));w.onmessage=e=>parent.postMessage(String(e.data),'*');w.onerror=e=>parent.postMessage(e.message,'*');setTimeout(()=>w.terminate(),2000)</script>`,
          );
        }}
      >
        Run code
      </button>
      <button
        onClick={() => {
          run("");
          set(starter);
          show("");
        }}
      >
        Reset
      </button>
      {source && (
        <iframe
          hidden
          title="Isolated runner"
          sandbox="allow-scripts"
          ref={frame}
          srcDoc={source}
        />
      )}
      <pre aria-live="polite">
        {output === "12" ? "12 · Challenge complete!" : output}
      </pre>
    </>
  );
}

type Message = { name: string; text: string; time: number };
export function Rooms() {
  const request = useRef(0);
  const [room, setRoom] = useState("");
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, show] = useState("");
  const [busy, wait] = useState(false);
  async function sync(id: string, create = false, send = false) {
    const sequence = ++request.current;
    wait(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room: id,
          create,
          name,
          text: send ? text : undefined,
        }),
      });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (sequence !== request.current) return;
      setRoom(data.id);
      setMessages(data.messages);
      if (create) history.replaceState(history.state, "", "#room=" + data.id);
      show("");
      if (send) setText("");
    } catch {
      if (sequence !== request.current) return;
      show(
        "Could not open or update this room. Check your link or refresh and retry.",
      );
    } finally {
      if (sequence === request.current) wait(false);
    }
  }
  useEffect(() => {
    function openInvite() {
      if (location.hash.startsWith("#room=")) void sync(location.hash.slice(6));
      else {
        request.current++;
        wait(false);
        setRoom("");
        setMessages([]);
      }
    }
    openInvite();
    window.addEventListener("hashchange", openInvite);
    return () => window.removeEventListener("hashchange", openInvite);
  }, []);
  return (
    <>
      <h2>Study rooms</h2>
      <p>
        Anyone with the invite link can read and post. Use a nickname. The last
        100 messages are stored on Vercel.
      </p>
      {!room ? (
        <button disabled={busy} onClick={() => sync("", true)}>
          Create study room
        </button>
      ) : (
        <>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.href);
                show("Invite copied");
              } catch {
                show("Copy your address bar to invite others.");
              }
            }}
          >
            Copy invite link
          </button>
          <button disabled={busy} onClick={() => sync(room)}>
            Refresh messages
          </button>
          <button
            onClick={() => {
              request.current++;
              wait(false);
              setText("");
              location.hash = "rooms";
              setRoom("");
              setMessages([]);
              show("");
            }}
          >
            Leave
          </button>
          {messages.map((m, i) => (
            <p key={i}>
              <strong>{m.name}</strong> · {new Date(m.time).toLocaleString()}
              <br />
              {m.text}
            </p>
          ))}
          <input
            placeholder="Nickname"
            maxLength={30}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <textarea
            maxLength={800}
            placeholder="Share a question…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button
            disabled={busy || !name.trim() || !text.trim()}
            onClick={() => sync(room, false, true)}
          >
            Post message
          </button>
        </>
      )}
      <p role="status">{status}</p>
    </>
  );
}

export function Checkpoint({ earn }: { earn: () => void }) {
  const [url, set] = useState("");
  const [error, show] = useState("");
  useEffect(() => {
    set(preferences.getItem("edu-proof") || "");
  }, []);
  return (
    <>
      <h2>JavaScript basics</h2>
      <p>
        Pass all three questions for a signed practice certificate. Your chosen
        display name will be visible to anyone with the QR link.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          try {
            const response = await fetch("/api/credential", {
              method: "POST",
              body: JSON.stringify({
                name: data.get("name"),
                answers: [0, 1, 2].map((i) => Number(data.get(String(i)))),
              }),
            });
            if (!response.ok) {
              show("Check all three answers and your name, then retry.");
              return;
            }
            const link =
              location.origin +
              "/verify?token=" +
              (await response.json()).token;
            preferences.setItem("edu-proof", link);
            set(link);
            show("");
            earn();
          } catch {
            show("Unable to issue a certificate. Try again.");
          }
        }}
      >
        <input name="name" placeholder="Display name" required maxLength={60} />
        {[
          ["What does [1, 2].length return?", "1", "2", "3"],
          ["Which declares a constant?", "let", "var", "const"],
          ["What does 5 % 2 return?", "1", "2", "2.5"],
        ].map(([q, ...options], i) => (
          <fieldset key={q}>
            <legend>{q}</legend>
            {options.map((option, j) => (
              <label key={j}>
                <input required type="radio" name={String(i)} value={j} />{" "}
                {option}
              </label>
            ))}
          </fieldset>
        ))}
        <button>Submit answers</button>
      </form>
      <p>{error}</p>
      {url && url.startsWith(location.origin + "/verify?token=") && (
        <div className="award">
          <h2>JavaScript basics · Passed</h2>
          <QRCodeSVG value={url} size={180} marginSize={4} />
          <a href={url}>Verify certificate ↗</a>
          <button onClick={() => window.print()}>Print or save PDF</button>
        </div>
      )}
    </>
  );
}
