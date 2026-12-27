(() => {
 const $=s=>document.querySelector(s), money=n=>new Intl.NumberFormat("ar-EG").format(Number(n)||0)+" جنيه";
 const toast=t=>{const e=$("#toast");e.textContent=t;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),2300)};
 const configured=window.SUPABASE_URL?.startsWith("https://")&&!window.SUPABASE_URL.includes("YOUR-PROJECT")&&window.SUPABASE_ANON_KEY&&!window.SUPABASE_ANON_KEY.includes("YOUR_");
 const db=configured?window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY):null;
 let books=[],settings={},cart=[];
 async function load(){
   if(!db){$("#productGrid").innerHTML='<div class="loading">المتجر جاهز للتوصيل بقاعدة البيانات. أكمل إعداد Supabase حسب ملف README.</div>';return}
   const [b,s]=await Promise.all([db.from("products").select("*").eq("is_active",true).order("created_at",{ascending:false}),db.from("store_settings").select("*").eq("id",1).maybeSingle()]);
   if(b.error){$("#productGrid").innerHTML='<div class="loading">تعذر تحميل المنتجات. تأكد من تنفيذ ملف supabase-schema.sql.</div>';return}
   books=b.data||[];settings=s.data||{};render();
   const cats=[...new Set(books.map(x=>x.category).filter(Boolean))];$("#category").innerHTML='<option value="">كل التصنيفات</option>'+cats.map(c=>`<option>${esc(c)}</option>`).join("");
   if(settings.whatsapp_number)$("#waSupport").href=`https://wa.me/${settings.whatsapp_number}`;
   if(settings.vodafone_cash_number)$("#cashInfo").textContent=`فودافون كاش: ${settings.vodafone_cash_number}${settings.wallet_name?" — "+settings.wallet_name:""}${settings.payment_note?" | "+settings.payment_note:""}`;
 }
 function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
 function render(){const q=$("#search").value.trim().toLowerCase(),cat=$("#category").value;
 const list=books.filter(b=>(!cat||b.category===cat)&&(`${b.title} ${b.author||""} ${b.category||""}`).toLowerCase().includes(q));
 $("#productGrid").innerHTML=list.length?list.map(b=>`<article class="product"><div class="cover-wrap">${b.image_url?`<img class="cover" style="object-fit:cover" src="${esc(b.image_url)}" alt="${esc(b.title)}">`:`<div class="cover" style="background:linear-gradient(145deg,#a57958,#4e2b1b)"><b>${esc(b.title)}</b></div>`}</div><div class="product-info"><h3>${esc(b.title)}</h3><p>${esc(b.author||b.category||"")}</p><div class="product-meta"><span class="price">${money(b.price)}</span><span class="availability ${b.is_available?"":"no"}">${b.is_available?"متوفر":"غير متوفر"}</span></div><button class="add" ${b.is_available?"":"disabled"} onclick="window.addBook(${Number(b.id)})">${b.is_available?"أضف إلى السلة":"غير متوفر حالياً"}</button></div></article>`).join(""):'<div class="loading">لا توجد كتب مطابقة حالياً.</div>'}
 function updateCart(){ $("#cartCount").textContent=cart.reduce((n,x)=>n+x.qty,0);$("#cartRows").innerHTML=cart.length?cart.map(x=>`<div class="cart-row"><span>${esc(x.title)} × ${x.qty}</span><b>${money(x.price*x.qty)}</b><button onclick="window.removeBook(${x.id})">حذف</button></div>`).join(""):'<p class="muted">سلتك فارغة حالياً.</p>';$("#total").textContent=money(cart.reduce((n,x)=>n+x.price*x.qty,0))}
 window.addBook=id=>{const b=books.find(x=>Number(x.id)===id);if(!b||!b.is_available)return;const old=cart.find(x=>Number(x.id)===id);old?old.qty++:cart.push({...b,qty:1});updateCart();toast("تمت إضافة الكتاب إلى السلة")};
 window.removeBook=id=>{cart=cart.filter(x=>Number(x.id)!==id);updateCart()};
 function toggleCart(open){$("#cart").classList.toggle("show",open);$("#shade").classList.toggle("show",open)}
 $(".cart-open").onclick=()=>toggleCart(true);$("#cartClose").onclick=()=>toggleCart(false);$("#shade").onclick=()=>toggleCart(false);
 $("#searchJump").onclick=()=>$("#search").focus();$("#search").oninput=render;$("#category").onchange=render;
 $("#placeOrder").onclick=async()=>{
   if(!db){toast("المتجر لم يتم ربطه بقاعدة البيانات بعد");return}
   if(!cart.length){toast("أضف كتاباً إلى السلة أولاً");return}
   const name=$("#customerName").value.trim(),phone=$("#customerPhone").value.trim(),note=$("#customerNote").value.trim();
   if(!name||!phone){toast("اكتب الاسم ورقم الهاتف");return}
   const items=cart.map(x=>({product_id:x.id,title:x.title,quantity:x.qty,unit_price:Number(x.price)})),total=cart.reduce((n,x)=>n+x.qty*Number(x.price),0);
   const {data,error}=await db.from("orders").insert({customer_name:name,customer_phone:phone,customer_note:note,items,total,status:"new"}).select("id").single();
   if(error){toast("تعذر تسجيل الطلب: "+error.message);return}
   const lines=cart.map(x=>`• ${x.title} × ${x.qty} = ${money(x.price*x.qty)}`).join("\n");
   const msg=`طلب جديد من سطور\nرقم الطلب: ${data.id}\nالاسم: ${name}\nالهاتف: ${phone}\n${lines}\nالإجمالي: ${money(total)}\nملاحظات: ${note||"لا يوجد"}\nفودافون كاش: ${settings.vodafone_cash_number||"يرجى التواصل لتأكيد بيانات الدفع"}`;
   if(settings.whatsapp_number)window.open(`https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(msg)}`,"_blank");
   cart=[];updateCart();toggleCart(false);toast("تم تسجيل طلبك بنجاح");
 };
 $("#year").textContent=new Date().getFullYear();
 const obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");obs.unobserve(e.target)}}),{threshold:.1});document.querySelectorAll(".reveal").forEach(e=>obs.observe(e));
 load();
})();