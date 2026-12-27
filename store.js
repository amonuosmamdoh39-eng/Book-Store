 
let allBooks = [];

function getSupabaseClient() {
  if (
    !window.supabase ||
    !window.SUPABASE_URL ||
    !window.SUPABASE_ANON_KEY
  ) {
    console.error("إعدادات Supabase غير مكتملة.");
    return null;
  }

  return window.supabase.createClient(
    window.SUPABASE_URL,
    window.SUPABASE_ANON_KEY
  );
}

const db = getSupabaseClient();

async function loadBooks() {
  const container = document.getElementById("books-container");

  if (!container) return;

  if (!db) {
    container.innerHTML = "<p>تعذر الاتصال بقاعدة البيانات.</p>";
    return;
  }

  container.innerHTML = "<p>جاري تحميل الروايات...</p>";

  const { data, error } = await db
    .from("books")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Books Error:", error.message);
    container.innerHTML = "<p>حدث خطأ أثناء تحميل الكتب.</p>";
    return;
  }

  allBooks = data || [];
  displayBooks(allBooks);
}

function displayBooks(books) {
  const container = document.getElementById("books-container");

  if (!container) return;

  if (!books || books.length === 0) {
    container.innerHTML = "<p>لا توجد روايات متاحة حاليًا.</p>";
    return;
  }

  container.innerHTML = "";

  books.forEach((book) => {
    const card = document.createElement("article");
    card.className = "book-card";

    const image = document.createElement("img");
    image.src = book.image_url || "./icon.svg";
    image.alt = book.title || "كتاب";
    image.loading = "lazy";

    image.onerror = () => {
      image.onerror = null;
      image.src = "./icon.svg";
    };

    const title = document.createElement("h3");
    title.textContent = book.title || "بدون عنوان";

    const category = document.createElement("p");
    category.textContent = book.category || "عام";

    const price = document.createElement("div");
    price.className = "book-price";
    price.textContent = `${book.price ?? 0} جنيه`;

    const availability = document.createElement("p");
    availability.textContent = book.available
      ? "متوفر"
      : "غير متوفر";

    availability.style.color = book.available ? "#168b55" : "#d33";

    card.append(image, title, category, price, availability);
    container.appendChild(card);
  });
}

function filterBooks(category) {
  if (category === "الكل") {
    displayBooks(allBooks);
    return;
  }

  const filtered = allBooks.filter((book) => {
    return book.category === category;
  });

  displayBooks(filtered);
}

loadBooks();
