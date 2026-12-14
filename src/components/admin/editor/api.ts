/** One place where the editor talks to its API, so errors carry the server's sentence. */
export async function postContent<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch("/api/admin/content", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data as { error?: string } | null)?.error ?? "The change did not save. Try again.";
    throw new Error(message);
  }
  return data as T;
}
