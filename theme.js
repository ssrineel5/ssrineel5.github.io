// Runs before first paint. Black is the default; white only if the visitor chose it here.
try { if (localStorage.getItem("srMode") === "light") document.documentElement.dataset.theme = "light"; } catch (e) {}
document.documentElement.classList.add("js");
