(() => {
 const $=s=>document.querySelector(s),toast=t=>{const e=$("#toast");e.textContent=t;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),2300)};
 const configured=window.SUPABASE_URL?.startsWith("https://")&&!window.SUPABASE_URL.includes("YOUR-PROJECT")&&window.SUPABASE_ANON_KEY&&!window.SUPABASE_ANON_KEY.includes("YOUR_");
 const db=configured?window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY):null;
 let currentUser=null,products=[],editingImage=null;
 function fail(t){$("#loginError").textContent=t}
 async function verify(){
  if(!db){fail("أكمل إعداد supabase-config.js أولاً.");return}
  const {data:{session}}=await db.auth.getSession();
  if(!session)return;
  currentUser=session.user;
  const {data,error}=await db.rpc("is_store_admin");
  if(error||!data){await db.auth.signOut();fail("هذا الحساب غير مصرح له بإدارة المتجر.");return}
  $("#loginPanel").hidden=true;$("#dashboard").hidden=false;await Promise.all([loadProducts(),loadSettings(),loadOrders()]);
 }
 $("#loginForm").onsubmit=async e=>{e.preventDefault();fail("");if(!db){fail("أكمل إعداد Supabase أولاً.");return}
  const {error}=await db.auth.signInWithPassword({email:$("#email").value.trim(),password:$("#password").value});
  if(error){fail("تعذر تسجيل الدخول. راجع البريد وكلمة المرور.");return}await verify()};
 $("#logout").onclick=async()=>{await db.auth.signOut();location.reload()};
 document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".tab-panel").forEach(x=>x.hidden=x.id!==b.dataset.tab)});
 function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
 async function loadProducts(){const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});if(error){$("#booksAdmin").textContent="تعذر تحميل الكتب: "+error.message;return}products=data||[];$("#booksAdmin").innerHTML=products.length?products.map(p=>`<div class="admin-item"><div class="admin-thumb" style="display:grid;place-items:center;color:white;background:#80583d">${p.image_url?`<img src="${esc(p.image_url)}" style="width:100%;height:100%;object-fit:cover">`:"كتاب"}</div><div class="admin-item-main"><b>${esc(p.title)} — ${Number(p.price)} جنيه</b><small>${esc(p.category||"بدون تصنيف")} · ${p.is_available?"متوفر":"غير متوفر"} · ${p.is_active?"ظاهر في المتجر":"مخفي"}</small></div><div class="admin-actions"><button class="small-btn" onclick="window.editProduct(${p.id})">تعديل</button><button class="small-btn" onclick="window.toggleAvailable(${p.id})">${p.is_available?"اجعله غير متوفر":"اجعله متوفراً"}</button><button class="small-btn danger" onclick="window.deleteProduct(${p.id})">حذف</button></div></div>`).join(""):'<p class="muted">لا توجد كتب بعد. اضغط إضافة كتاب للبدء.</p>'}
 window.editProduct=id=>{const p=products.find(x=>x.id===id);if(!p)return;$("#modalTitle").textContent="تعديل كتاب";$("#bookId").value=p.id;$("#bookTitle").value=p.title;$("#bookAuthor").value=p.author||"";$("#bookCategory").value=p.category||"";$("#bookPrice").value=p.price;$("#bookAvailable").value=String(p.is_available);$("#bookDescription").value=p.description||"";editingImage=p.image_url||null;$("#currentImage").textContent=editingImage?"توجد صورة حالية — ارفع صورة جديدة لاستبدالها.":"";$("#bookError").textContent="";$("#modalShade").classList.add("show")};
 window.toggleAvailable=async id=>{const p=products.find(x=>x.id===id);const {error}=await db.from("products").update({is_available:!p.is_available}).eq("id",id);if(error)toast(error.message);else{toast("تم تحديث حالة التوفر");loadProducts()}};
 window.deleteProduct=async id=>{if(!confirm("هل تريد حذف هذا الكتاب؟"))return;const {error}=await db.from("products").delete().eq("id",id);if(error)toast(error.message);else{toast("تم حذف الكتاب");loadProducts()}};
 $("#newBook").onclick=()=>{$("#bookForm").reset();$("#bookId").value="";$("#modalTitle").textContent="إضافة كتاب جديد";editingImage=null;$("#currentImage").textContent="";$("#bookError").textContent="";$("#modalShade").classList.add("show")};
 function closeModal(){$("#modalShade").classList.remove("show")}$("#modalClose").onclick=closeModal;$("#modalShade").onclick=e=>{if(e.target===$("#modalShade"))closeModal()};
 $("#bookForm").onsubmit=async e=>{e.preventDefault();$("#bookError").textContent="";const id=$("#bookId").value;let image_url=editingImage;const file=$("#bookImage").files[0];
  if(file){if(!file.type.startsWith("image/")){$("#bookError").textContent="اختر ملف صورة صالحاً.";return}if(file.size>5*1024*1024){$("#bookError").textContent="حجم الصورة يجب ألا يتجاوز 5 ميجابايت.";return}
   const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"");const path=`${crypto.randomUUID()}.${ext}`;const up=await db.storage.from("product-images").upload(path,file,{upsert:false,contentType:file.type});if(up.error){$("#bookError").textContent="فشل رفع الصورة: "+up.error.message;return}image_url=db.storage.from("product-images").getPublicUrl(path).data.publicUrl;
  }
  const payload={title:$("#bookTitle").value.trim(),author:$("#bookAuthor").value.trim(),category:$("#bookCategory").value.trim(),price:Number($("#bookPrice").value),is_available:$("#bookAvailable").value==="true",description:$("#bookDescription").value.trim(),image_url,is_active:true};
  const result=id?await db.from("products").update(payload).eq("id",id):await db.from("products").insert(payload);
  if(result.error){$("#bookError").textContent=result.error.message;return}closeModal();toast("تم حفظ بيانات الكتاب");await loadProducts();
 };
 async function loadSettings(){const {data,error}=await db.from("store_settings").select("*").eq("id",1).maybeSingle();if(error)return;const s=data||{};$("#settingWhatsapp").value=s.whatsapp_number||"";$("#settingVodafone").value=s.vodafone_cash_number||"";$("#settingWalletName").value=s.wallet_name||"";$("#settingPaymentNote").value=s.payment_note||""}
 $("#settingsForm").onsubmit=async e=>{e.preventDefault();const payload={id:1,whatsapp_number:$("#settingWhatsapp").value.trim().replace(/\D/g,""),vodafone_cash_number:$("#settingVodafone").value.trim(),wallet_name:$("#settingWalletName").value.trim(),payment_note:$("#settingPaymentNote").value.trim()};const {error}=await db.from("store_settings").upsert(payload);$("#settingsMessage").textContent=error?"تعذر الحفظ: "+error.message:"تم حفظ إعدادات المتجر بنجاح."};
 async function loadOrders(){const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false}).limit(100);if(error){$("#ordersAdmin").textContent="تعذر تحميل الطلبات: "+error.message;return}$("#ordersAdmin").innerHTML=data?.length?data.map(o=>`<article class="order-item"><div class="order-head"><b>طلب #${o.id} — ${esc(o.customer_name)}</b><span class="availability ${o.status==="new"?"":"no"}">${esc(o.status)}</span></div><p>الهاتف: ${esc(o.customer_phone)}\n${(o.items||[]).map(i=>`${esc(i.title)} × ${i.quantity} — ${i.unit_price} جنيه`).join("\n")}\nالإجمالي: ${Number(o.total)} جنيه\nملاحظات: ${esc(o.customer_note||"لا يوجد")}</p><div class="admin-actions"><button class="small-btn" onclick="window.setOrderStatus(${o.id},'processing')">قيد التجهيز</button><button class="small-btn" onclick="window.setOrderStatus(${o.id},'completed')">مكتمل</button><button class="small-btn danger" onclick="window.setOrderStatus(${o.id},'cancelled')">إلغاء</button></div></article>`).join(""):'<p class="muted">لا توجد طلبات حتى الآن.</p>'}
 window.setOrderStatus=async(id,status)=>{const {error}=await db.from("orders").update({status}).eq("id",id);if(error)toast(error.message);else{toast("تم تحديث حالة الطلب");loadOrders()}};
 $("#refreshOrders").onclick=loadOrders;
 verify();
})();