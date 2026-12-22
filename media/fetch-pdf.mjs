export async function fetchPdf(url, load = fetch) {
  const response = await load(url);
  if (!response.ok) throw new Error(`Datei nicht ladbar (Status ${response.status}).`);
  return response.arrayBuffer();
}
