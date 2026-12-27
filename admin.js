 
const db = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_ANON_KEY
);

const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("login-message");
const dashboard = document.getElementById("dashboard-section");
const logoutButton = document.getElementById("logout-button");
const bookForm = document.getElementById("book-form");
const bookMessage = document.getElementById("book-message");
const booksList = document.getElementById("admin-books-list");

function showMessage(element, message, success = false) {
  if (!element) return;
  element.textContent = message;
  element.style.color = success ? "green" : "red";
}

async function loadAdminBooks() {
  const { data, error } = await db
    .from("books")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    showMessage(bookMessage, error.message);
    return;
  }

  booksList.innerHTML = "";

  data.forEach((book) => {
    const item = document.createElement("div");
    item.className = "admin-book";

    const title = document.createElement("strong");
    title.textContent = book.title || "بدون عنوان";

    const details = document.createElement("p");
    details.textContent =
      `التصنيف: ${book.category || "غير محدد"} | السعر: ${book.price ?? 0} جنيه`;

    const status = document.createElement("p");
    status.textContent = book.available ? "متوفر" : "غير متوفر";

    item.append(title, details, status);
    booksList.appendChild(item);
  });
}

async function verifyOwner(user) {
  const { data, error } = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    showMessage(loginMessage, "تعذر التحقق من صلاحيات المالك: " + error.message);
    return false;
  }

  if (!data) {
    showMessage(loginMessage, "هذا الحساب غير مسجل كمالك للمتجر.");
    await db.auth.signOut();
    return false;
  }

  loginForm.hidden = true;
  dashboard.hidden = false;
  await loadAdminBooks();
  return true;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  showMessage(loginMessage, "جاري تسجيل الدخول...", true);

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  const { data, error } = await db.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showMessage(loginMessage, "خطأ Supabase: " + error.message);
    return;
  }

  await verifyOwner(data.user);
});

logoutButton.addEventListener("click", async () => {
  await db.auth.signOut();
  dashboard.hidden = true;
  loginForm.hidden = false;
  loginForm.reset();
});

bookForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const title = document.getElementById("book-title").value.trim();
  const category = document.getElementById("book-category").value;
  const price = Number(document.getElementById("book-price").value);
  const image_url = document.getElementById("book-image").value.trim();
  const available = document.getElementById("book-available").checked;

  if (!title || !category || !Number.isFinite(price) || price < 0) {
    showMessage(bookMessage, "راجع بيانات الرواية والسعر.");
    return;
  }

  const { error } = await db.from("books").insert([{
    title,
    category,
    price,
    image_url,
    available
  }]);

  if (error) {
    showMessage(bookMessage, "تعذر إضافة الرواية: " + error.message);
    return;
  }

  showMessage(bookMessage, "تمت إضافة الرواية بنجاح.", true);
  bookForm.reset();
  await loadAdminBooks();
});

// استعادة جلسة المالك عند فتح الصفحة
(async () => {
  const { data, error } = await db.auth.getSession();

  if (error) {
    showMessage(loginMessage, error.message);
    return;
  }

  if (data.session) {
    await verifyOwner(data.session.user);
  }
})();
