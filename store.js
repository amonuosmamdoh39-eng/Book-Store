 
let allBooks = [];

const container = document.getElementById("books-container");

function getSupabaseClient() {
  if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_ANON_KEY) {
    return null;
  }

  if (!window.SUPABASE_URL.startsWith("https://") ||
      !window.SUPABASE_URL.endsWith(".supabase.co")) {
    return null;
  }

  return window.supabase.createClient(
    window.SUPABASE_URL,
    window.SUPABASE_ANON_KEY
  );
}

const db = getSupabaseClient();

async function loadBooks() {
  if (!db) {
    container.innerHTML = "<p>تعذر الاتصال بقاعدة البيانات. راجع إعدادات Supabase.</p>";
    return;
  }

  const { data, error } = await db
    .from("books")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Books error:", error);
    container.innerHTML = "<p>تعذر تحميل الروايات حاليًا.</p>";
    return;
  }

  allBooks = data || [];
  displayBooks(allBooks);
}

function displayBooks(books) {
  if (!books.length) {
    container.innerHTML = "<p>لا توجد روايات متاحة حاليًا.</p>";
    return;
  }

  container.innerHTML = books.map(book => `
    <article class="book-card">
      <img
        src="${escapeHTML(book.image_url || "")}"
        alt="${escapeHTML(book.title || "كتاب")}"
        onerror="this.src='https://placehold.co/400x550?text=Book'"
      >
      <div class="book-info">
        <h3>${escapeHTML(book.title || "")}</h3>
        <p>${escapeHTML(book.category || "")}</p>
        <div class="book-price">${Number(book.price || 0)} جنيه</div>
        <p>${book.available ? "متوفر" : "غير متوفر"}</p>
      </div>
    </article>
  `).join("");
}

function filterBooks(category) {
  if (category === "all") {
    displayBooks(allBooks);
    return;
  }

  const filtered = allBooks.filter(
    book => book.category === category
  );

  displayBooks(filtered);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

loadBooks();
