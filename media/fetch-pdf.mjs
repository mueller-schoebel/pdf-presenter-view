export async function fetchPdf(url, load = fetch) {
  const response = await load(url);
  if (!response.ok) throw new Error(`Could not load the file (status ${response.status}).`);
  return response.arrayBuffer();
}
