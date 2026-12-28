
export async function fetchGistFile(gistUrl) {
  let url;

  try {
    url = new URL(gistUrl.trim());
  } catch {
    throw new Error("Invalid Gist URL.");
  }

  if (url.hostname !== "gist.github.com" || url.protocol !== "https:") {
    throw new Error("Please enter a valid GitHub Gist URL.");
  }

  const match = url.pathname.match(
    /\/(?:[^/]+\/)?([a-f0-9]{32})\/?$/i
  );

  if (!match) {
    throw new Error("Could not identify the Gist ID.");
  }

  const response = await fetch(
    `https://api.github.com/gists/${match[1]}`,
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

  const encryptedFile = files.find(file => {
    const name = file.filename.toLowerCase();
    return name.endsWith(".pnr") || name.endsWith(".pnr.b64");
  });

  if (!encryptedFile || !encryptedFile.raw_url) {
    throw new Error(
      "No .pnr or .pnr.b64 encrypted file found in this Gist."
    );
  }

  const fileResponse = await fetch(encryptedFile.raw_url);

  if (!fileResponse.ok) {
    throw new Error("Could not download encrypted file.");
  }

  let blob;

  if (encryptedFile.filename.toLowerCase().endsWith(".b64")) {
    const base64 = (await fileResponse.text()).replace(/\s/g, "");

    let binary;

    try {
      binary = atob(base64);
    } catch {
      throw new Error("Invalid Base64 file.");
    }

    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    blob = new Blob([bytes], {
      type: "application/octet-stream"
    });
  } else {
    blob = await fileResponse.blob();
  }

  return {
    blob,
    filename: encryptedFile.filename.replace(/\.b64$/i, ""),
    description: gist.description || ""
  };
}
