import { verify } from "@/lib/credential";
export default async function Verification({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const token = (await searchParams).token;
  const data = typeof token === "string" ? verify(token) : null;
  return (
    <main style={{ padding: "140px 8%", minHeight: "75vh" }}>
      <h1>{data ? "Verified EduVerse record" : "Invalid certificate"}</h1>
      {data && (
        <>
          <h2>{data.name}</h2>
          <p>{data.title}</p>
          <p>Issued {data.date}</p>
          <small>
            This verifies the record issued by EduVerse. Identity and
            independent proficiency are not verified.
          </small>
        </>
      )}
    </main>
  );
}
