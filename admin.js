 
// =====================================
// إعداد الاتصال بـ Supabase
// =====================================

const supabaseClient = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_ANON_KEY
);

// عناصر الصفحة
const loginForm = document.getElementById("login-form");
const loginSection = document.getElementById("login-section");
const dashboardSection = document.getElementById("dashboard-section");
const loginMessage = document.getElementById("login-message");

const bookForm = document.getElementById("book-form");
const bookMessage = document.getElementById("book-message");
const booksList = document.getElementById("admin-books-list");
const logoutButton = document.getElementById("logout-button");

// =====================================
// رسائل الصفحة
// =====================================

function showMessage(element, message, isError = false) {
  if (!element) return;

  element.textContent = message;
  element.style.color = isError ? "#ff7777" : "#d8b875";
}

// =====================================
// إظهار لوحة الإدارة
// =====================================

function showDashboard() {
  if (loginSection) loginSection.hidden = true;
  if (dashboardSection) dashboardSection.hidden = false;
}

function showLogin() {
  if (loginSection) loginSection.hidden = false;
  if (dashboardSection) dashboardSection.hidden = true;
}

// =====================================
// التحقق من أن المستخدم هو المالك
// =====================================

async function verifyOwner(userId) {
  const { data, error } = await supabaseClient
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Owner verification error:", error);
    throw new Error("تعذر التحقق من صلاحيات المالك. راجع إعدادات قاعدة البيانات.");
  }

  return Boolean(data);
}

// =====================================
// تسجيل الدخول
// =====================================

loginForm?.addEventListener("submit", async function(event) {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  showMessage(loginMessage, "جاري تسجيل الدخول...");

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    console.error("Login error:", error);
    showMessage(loginMessage, "بيانات الدخول غير صحيحة أو تعذر الاتصال.", true);
    return;
  }

  try {
    const isOwner = await verifyOwner(data.user.id);

    if (!isOwner) {
      await supabaseClient.auth.signOut();
      showMessage(loginMessage, "هذا الحساب ليس لديه صلاحية المالك.", true);
      return;
    }

    showDashboard();
    await loadAdminBooks();

  } catch (error) {
    await supabaseClient.auth.signOut();
    showMessage(loginMessage, error.message, true);
  }
});

// =====================================
// إضافة كتاب
// =====================================

bookForm?.addEventListener("submit", async function(event) {
  event.preventDefault();

  showMessage(bookMessage, "جاري إضافة الكتاب...");

  const { data: sessionData } = await supabaseClient.auth.getSession();
  const user = sessionData.session?.user;

  if (!user) {
    showMessage(bookMessage, "انتهت الجلسة. سجل الدخول مرة أخرى.", true);
    showLogin();
    return;
  }

  try {
    const isOwner = await verifyOwner(user.id);

    if (!isOwner) {
      await supabaseClient.auth.signOut();
      showLogin();
      showMessage(loginMessage, "ليس لديك صلاحية الإدارة.", true);
      return;
    }

    const title = document.getElementById("book-title").value.trim();
    const category = document.getElementById("book-category").value.trim();
    const price = Number(document.getElementById("book-price").value);
    const imageUrl = document.getElementById("book-image").value.trim();
    const available = document.getElementById("book-available").checked;

    if (!title || !category || !Number.isFinite(price) || price < 0) {
      showMessage(bookMessage, "راجع بيانات الكتاب والسعر.", true);
      return;
    }

    const { error } = await supabaseClient
      .from("books")
      .insert([{
        title: title,
        category: category,
        price: price,
        image_url: imageUrl || null,
        available: available
      }]);

    if (error) {
      console.error("Add book error:", error);
      showMessage(bookMessage, "تعذرت إضافة الكتاب. راجع الأعمدة وسياسات قاعدة البيانات.", true);
      return;
    }

    bookForm.reset();
    showMessage(bookMessage, "تمت إضافة الكتاب بنجاح.");
    await loadAdminBooks();

  } catch (error) {
    console.error(error);
    showMessage(bookMessage, error.message, true);
  }
});

// =====================================
// تحميل الكتب في لوحة الإدارة
// =====================================

async function loadAdminBooks() {
  if (!booksList) return;

  booksList.textContent = "جاري تحميل الكتب...";

  const { data, error } = await supabaseClient
    .from("books")
    .select("id, title, category, price, available")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Load books error:", error);
    booksList.textContent = "تعذر تحميل الكتب. راجع صلاحيات قاعدة البيانات.";
    return;
  }

  if (!data || data.length === 0) {
    booksList.textContent = "لا توجد كتب مسجلة حتى الآن.";
    return;
  }

  booksList.innerHTML = data.map(book => `
    <div class="admin-book-item">
      <div>
        <h3>${escapeHTML(book.title || "كتاب بدون عنوان")}</h3>
        <p>
          ${escapeHTML(book.category || "عام")}
          — ${Number(book.price).toLocaleString("ar-EG")} جنيه
        </p>
        <p>${book.available ? "متاح للبيع" : "غير متاح"}</p>
      </div>
    </div>
  `).join("");
}

// =====================================
// حماية عرض النصوص
// =====================================

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// =====================================
// تسجيل الخروج
// =====================================

logoutButton?.addEventListener("click", async function() {
  await supabaseClient.auth.signOut();
  showLogin();
  showMessage(loginMessage, "تم تسجيل الخروج.");
});

// =====================================
// فحص الجلسة عند فتح الصفحة
// =====================================

async function checkSession() {
  showLogin();

  const { data, error } = await supabaseClient.auth.getSession();

  if (error || !data.session) return;

  try {
    const isOwner = await verifyOwner(data.session.user.id);

    if (!isOwner) {
      await supabaseClient.auth.signOut();
      return;
    }

    showDashboard();
    await loadAdminBooks();

  } catch (error) {
    console.error(error);
    await supabaseClient.auth.signOut();
    showLogin();
    showMessage(loginMessage, error.message, true);
  }
}

checkSession();
