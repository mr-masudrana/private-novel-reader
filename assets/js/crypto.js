
const MAGIC = new Uint8Array([80, 78, 82, 49]); // PNR1
const SALT_LENGTH = 16;
const IV_LENGTH = 12;
const ITERATIONS = 600000;

async function deriveKey(password, salt) {
  const encoder = new TextEncoder();

  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: ITERATIONS,
      hash: "SHA-256"
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptFile(file, password) {
  if (!password) throw new Error("Password is required.");

  const salt = crypto.getRandomValues(
    new Uint8Array(SALT_LENGTH)
  );

  const iv = crypto.getRandomValues(
    new Uint8Array(IV_LENGTH)
  );

  const key = await deriveKey(password, salt);
  const data = await file.arrayBuffer();

  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );

  const result = new Uint8Array(
    MAGIC.length +
    SALT_LENGTH +
    IV_LENGTH +
    encrypted.byteLength
  );

  let offset = 0;

  result.set(MAGIC, offset);
  offset += MAGIC.length;

  result.set(salt, offset);
  offset += SALT_LENGTH;

  result.set(iv, offset);
  offset += IV_LENGTH;

  result.set(new Uint8Array(encrypted), offset);

  return new Blob([result], {
    type: "application/octet-stream"
  });
}

export async function decryptFile(encryptedFile, password) {
  if (!password) throw new Error("Password is required.");

  const data = new Uint8Array(
    await encryptedFile.arrayBuffer()
  );

  const headerLength = MAGIC.length + SALT_LENGTH + IV_LENGTH;

  if (data.length <= headerLength + 16) {
    throw new Error("Invalid or incomplete encrypted file.");
  }

  for (let i = 0; i < MAGIC.length; i++) {
    if (data[i] !== MAGIC[i]) {
      throw new Error("Unsupported encrypted file format.");
    }
  }

  let offset = MAGIC.length;

  const salt = data.slice(offset, offset + SALT_LENGTH);
  offset += SALT_LENGTH;

  const iv = data.slice(offset, offset + IV_LENGTH);
  offset += IV_LENGTH;

  const ciphertext = data.slice(offset);

  const key = await deriveKey(password, salt);

  try {
    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      ciphertext
    );

    return new Blob([decrypted], {
      type: "application/octet-stream"
    });
  } catch {
    throw new Error("Incorrect password or corrupted file.");
  }
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

