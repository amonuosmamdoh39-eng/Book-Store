 
const supabaseClient = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_ANON_KEY
);

const loginForm = document.getElementById("login-form");
const loginSection = document.getElementById("login-section");
const dashboardSection = document.getElementById("dashboard-section");
const loginMessage = document.getElementById("login-message");
const bookMessage = document.getElementById("book-message");
const logoutButton = document.getElementById("logout-button");
const bookForm = document.getElementById("book-form");
const booksList = document.getElementById("admin-books-list");

// التحقق من أن المستخدم هو مالك المتجر
async function verifyOwner(user) {
  const { data, error } = await supabaseClient
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Owner verification error:", error.message);
    return false;
  }

  return !!data;
}

// عرض لوحة التحكم
function showDashboard() {
  loginSection.hidden = true;
  dashboardSection.hidden = false;
  loadAdminBooks();
}

// عرض صفحة الدخول
function showLogin() {
  loginSection.hidden = false;
  dashboardSection.hidden = true;
}

// تسجيل الدخول
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginMessage.textContent = "جاري تسجيل الدخول...";

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    loginMessage.textContent = "فشل تسجيل الدخول. راجع بيانات الحساب.";
    console.error(error.message);
    return;
  }

  const isOwner = await verifyOwner(data.user);

  if (!isOwner) {
    await supabaseClient.auth.signOut();
    loginMessage.textContent = "هذا الحساب غير مصرح له بإدارة المتجر.";
    return;
  }

  loginMessage.textContent = "";
  showDashboard();
});

// إضافة رواية
bookForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  bookMessage.textContent = "جاري إضافة الرواية...";

  const title = document.getElementById("book-title").value.trim();
  const category = document.getElementById("book-category").value;
  const price = Number(document.getElementById("book-price").value);
  const image_url = document.getElementById("book-image").value.trim();
  const available = document.getElementById("book-available").checked;

  const { error } = await supabaseClient
    .from("books")
    .insert([
      {
        title,
        category,
        price,
        image_url: image_url || null,
        available
      }
    ]);

  if (error) {
    bookMessage.textContent = "حدث خطأ أثناء إضافة الرواية.";
    console.error("Insert error:", error.message);
    return;
  }

  bookMessage.textContent = "تمت إضافة الرواية بنجاح.";
  bookForm.reset();

  document.getElementById("book-available").checked = true;

  loadAdminBooks();
});

// تحميل الروايات في لوحة التحكم
async function loadAdminBooks() {
  booksList.innerHTML = "<p>جاري تحميل الروايات...</p>";

  const { data, error } = await supabaseClient
    .from("books")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    booksList.innerHTML = "<p>تعذر تحميل الروايات.</p>";
    console.error(error.message);
    return;
  }

  if (!data || data.length === 0) {
    booksList.innerHTML = "<p>لا توجد روايات مضافة حتى الآن.</p>";
    return;
  }

  booksList.innerHTML = "";

  data.forEach((book) => {
    const item = document.createElement("div");
    item.className = "admin-book-item";

    const title = document.createElement("h3");
    title.textContent = book.title || "بدون عنوان";

    const category = document.createElement("p");
    category.textContent = "التصنيف: " + (book.category || "عام");

    const price = document.createElement("p");
    price.textContent = "السعر: " + (book.price ?? 0) + " جنيه";

    const availability = document.createElement("p");
    availability.textContent = book.available ? "متوفر" : "غير متوفر";

    item.append(title, category, price, availability);
    booksList.appendChild(item);
  });
}

// تسجيل الخروج
logoutButton.addEventListener("click", async () => {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    console.error("Logout error:", error.message);
    return;
  }

  showLogin();
  loginMessage.textContent = "تم تسجيل الخروج.";
});

// فحص الجلسة عند فتح الصفحة
async function checkSession() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error || !data.session) {
    showLogin();
    return;
  }

  const isOwner = await verifyOwner(data.session.user);

  if (isOwner) {
    showDashboard();
  } else {
    await supabaseClient.auth.signOut();
    showLogin();
    loginMessage.textContent = "هذا الحساب غير مصرح له.";
  }
}

checkSession();
