const $ = (selector) => document.querySelector(selector);
const setup = location.pathname === "/admin/setup";
if (setup) {
  $("#auth-title").textContent = "Kích hoạt tài khoản chủ quán";
  $("#auth-description").textContent = "Đặt mật khẩu riêng từ 12 ký tự. Liên kết kích hoạt chỉ dùng một lần.";
  $("#setup-label").hidden = false;
  $("#confirm-label").hidden = false;
  $("#auth-submit").textContent = "Kích hoạt & vào quản trị";
  $("#owner-password").autocomplete = "new-password";
  $("#owner-password").minLength = 12;
  $("#confirm-password").required = true;
  $("#setup-token").required = true;
  $("#setup-token").value = new URLSearchParams(location.hash.slice(1)).get("key") ?? "";
  // Remove the activation key from browser history immediately; never send it as a URL.
  history.replaceState(null, "", location.pathname);
}
$("#owner-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("#auth-submit"), message = $("#auth-message");
  const password = $("#owner-password").value;
  if (setup && password !== $("#confirm-password").value) { message.textContent = "Hai mật khẩu chưa khớp."; return; }
  button.disabled = true; message.textContent = "Đang xử lý…";
  try {
    const response = await fetch("/api/auth/" + (setup ? "setup" : "login"), {
      method: "POST", credentials: "same-origin",
      headers: { "content-type": "application/json", "x-arofine-client": "1" },
      body: JSON.stringify({ password, ...(setup ? { setupToken: $("#setup-token").value } : {}) }),
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.error ?? "Chưa đăng nhập được. Vui lòng thử lại.");
    location.replace("/admin");
  } catch (error) { message.textContent = error.message; button.disabled = false; }
});
