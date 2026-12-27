 
const supabaseClient = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_ANON_KEY
);

const booksContainer = document.getElementById("books-container");
const categoryButtons = document.querySelectorAll(".category-btn");

let allBooks = [];

async function loadBooks() {
  booksContainer.innerHTML =
    '<p class="loading-message">جاري تحميل الكتب...</p>';

  const { data, error } = await supabaseClient
    .from("books")
    .select("*")
    .eq("available", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Books loading error:", error);
    booksContainer.innerHTML =
      '<p class="empty-message">تعذر تحميل الكتب حاليًا. حاول مرة أخرى لاحقًا.</p>';
    return;
  }

  allBooks = data || [];
  displayBooks(allBooks);
}

function displayBooks(books) {
  if (!books.length) {
    booksContainer.innerHTML =
      '<p class="empty-message">لا توجد كتب متاحة حاليًا.</p>';
    return;
  }

  booksContainer.innerHTML = books.map(book => {
    const title = escapeHTML(book.title || "كتاب بدون عنوان");
    const category = escapeHTML(book.category || "عام");
    const image = safeImageURL(book.image_url);
    const price = Number(book.price);

    return `
      <article class="book-card">
        <img
          src="${image}"
          alt="${title}"
          loading="lazy"
          onerror="this.onerror=null;this.src='./icon.svg';"
        >

        <div class="book-info">
          <h3>${title}</h3>
          <p>${category}</p>
          <span class="book-price">
            ${Number.isFinite(price) ? price.toLocaleString("ar-EG") + " جنيه" : "السعر غير محدد"}
          </span>
        </div>
      </article>
    `;
  }).join("");
}

function filterBooks(category) {
  if (category === "الكل") {
    displayBooks(allBooks);
    return;
  }

  const filtered = allBooks.filter(book =>
    book.category === category
  );

  displayBooks(filtered);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function safeImageURL(value) {
  if (!value) return "./icon.svg";

  try {
    const url = new URL(value, window.location.href);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return escapeHTML(url.href);
    }
  } catch (error) {
    console.warn("Invalid book image URL");
  }

  return "./icon.svg";
}

categoryButtons.forEach(button => {
  button.addEventListener("click", () => {
    categoryButtons.forEach(item => item.classList.remove("active"));
    button.classList.add("active");

    filterBooks(button.dataset.category || "الكل");
  });
});

loadBooks();
