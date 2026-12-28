const fileInput = document.querySelector("#fileInput");
const openButtons = [document.querySelector("#openFileBtn"), document.querySelector("#heroOpenBtn")];
const readerSection = document.querySelector("#readerSection");
const readerContent = document.querySelector("#readerContent");
const documentTitle = document.querySelector("#documentTitle");
const emptyState = document.querySelector("#emptyState");
const toast = document.querySelector("#toast");
let fontSize = 18;
let toastTimer;

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

openButtons.forEach(button => button.addEventListener("click", () => fileInput.click()));

fileInput.addEventListener("change", async event => {
  const files = [...event.target.files];
  if (!files.length) return;
  if (files.length > 1) notify("Phase 1-এ একবারে একটি ফাইল খুলুন।");
  await openFile(files[0]);
  fileInput.value = "";
});

async function openFile(file) {
  const extension = file.name.split(".").pop().toLowerCase();
  const supportedText = ["txt", "md", "markdown", "html", "htm", "csv", "json", "xml", "rtf"];
  if (supportedText.includes(extension)) {
    const text = await file.text();
    if (["html", "htm"].includes(extension)) {
      const doc = new DOMParser().parseFromString(text, "text/html");
      readerContent.textContent = doc.body.innerText || doc.documentElement.innerText || "এই HTML ফাইলে দেখানোর মতো লেখা নেই।";
    } else {
      readerContent.textContent = text;
    }
  } else if (extension === "pdf") {
    notify("PDF Reader Phase 2-এ যুক্ত হবে।");
    return;
  } else if (extension === "epub") {
    notify("EPUB Reader Phase 3-এ যুক্ত হবে।");
    return;
  } else if (extension === "docx") {
    notify("DOCX Reader Phase 4-এ যুক্ত হবে।");
    return;
  } else {
    notify("এই ফরম্যাটটি এখনো সমর্থিত নয়।");
    return;
  }
  documentTitle.textContent = file.name;
  readerSection.classList.remove("hidden");
  emptyState.classList.add("hidden");
  readerSection.scrollIntoView({ behavior: "smooth", block: "start" });
  notify("ফাইল সফলভাবে খোলা হয়েছে।");
}

document.querySelector("#themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("light");
  document.querySelector("#themeToggle").textContent = document.body.classList.contains("light") ? "☀" : "☾";
});
document.querySelector("#fontUp").addEventListener("click", () => {
  fontSize = Math.min(32, fontSize + 1);
  readerContent.style.fontSize = `${fontSize}px`;
});
document.querySelector("#fontDown").addEventListener("click", () => {
  fontSize = Math.max(12, fontSize - 1);
  readerContent.style.fontSize = `${fontSize}px`;
});
document.querySelector("#closeReader").addEventListener("click", () => {
  readerSection.classList.add("hidden");
  emptyState.classList.remove("hidden");
});
