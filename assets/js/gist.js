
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
    if (response.status === 404) {
      throw new Error("Gist not found or unavailable.");
    }

    throw new Error(`GitHub API error: ${response.status}`);
  }

  const gist = await response.json();
  const files = Object.values(gist.files || {});

  const encryptedFile = files.find(
    file => file.filename.endsWith(".pnr")
  );

  if (!encryptedFile || !encryptedFile.raw_url) {
    throw new Error("No .pnr encrypted file found in this Gist.");
  }

  const fileResponse = await fetch(encryptedFile.raw_url);

  if (!fileResponse.ok) {
    throw new Error("Could not download encrypted file.");
  }

  const blob = await fileResponse.blob();

  return {
    blob,
    filename: encryptedFile.filename,
    description: gist.description || ""
  };
}


