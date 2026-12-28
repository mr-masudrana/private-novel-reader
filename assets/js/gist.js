
export async function fetchGistFile(gistUrl) {
  let url;

  try {
    url = new URL(gistUrl.trim());
  } catch {
    throw new Error("Invalid Gist URL.");
  }

  if (
    url.hostname !== "gist.github.com" ||
    url.protocol !== "https:"
  ) {
    throw new Error("Please enter a valid GitHub Gist URL.");
  }

  const match = url.pathname.match(
    /\/(?:[^/]+\/)?([a-f0-9]{32})\/?$/i
  );

  if (!match) {
    throw new Error("Could not identify the Gist ID.");
  }

  const gistId = match[1];

  const response = await fetch(
    `https://api.github.com/gists/${gistId}`,
    {
      headers: {
        Accept: "application/vnd.github+json"
      }
    }
  );

  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status}`);
  }

  const gist = await response.json();

  const files = Object.values(gist.files || {});

  const encryptedFile = files.find(file =>
    file.filename.toLowerCase().endsWith(".pnr")
  );

  if (!encryptedFile || !encryptedFile.raw_url) {
    throw new Error("No encrypted .pnr file found.");
  }

  const fileResponse = await fetch(encryptedFile.raw_url);

  if (!fileResponse.ok) {
    throw new Error("Could not download encrypted file.");
  }

  // Gist content is Base64 text
  const base64Text = (await fileResponse.text()).replace(/\s/g, "");

  let binary;

  try {
    binary = atob(base64Text);
  } catch {
    throw new Error("Invalid Base64 encrypted file.");
  }

  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const blob = new Blob(
    [bytes],
    { type: "application/octet-stream" }
  );

  return {
    blob,
    filename: encryptedFile.filename,
    description: gist.description || ""
  };
}
