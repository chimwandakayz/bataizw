/* BataiZW authentication — Supabase Auth v2.
 * Configure supabase_config.js with the project URL and publishable key.
 * Never place a service-role key in browser code.
 */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const config = window.BATAIZW_SUPABASE || {};
  const ready = Boolean(window.supabase && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url || "") && typeof config.anonKey === "string" && config.anonKey.length > 20 && !/YOUR_SUPABASE/i.test(config.anonKey));
  let client = null;
  let currentUser = null;
  let otpPhone = "";
  let busy = false;

  function message(id, text, kind = "error") {
    const el = $(id);
    if (!el) return;
    el.textContent = text;
    el.classList.remove("hidden", "text-red-700", "bg-red-50", "text-emerald-800", "bg-emerald-50");
    el.classList.add(kind === "success" ? "text-emerald-800" : "text-red-700", kind === "success" ? "bg-emerald-50" : "bg-red-50");
  }
  function clearMessage(id) { const el=$(id); if(el){el.textContent="";el.classList.add("hidden");} }
  function toast(text) { if (typeof window.showToast === "function") window.showToast(text); else console.info(text); }
  function setBusy(form, value) {
    form.querySelectorAll('button[type="submit"]').forEach(b => { b.disabled=value; b.setAttribute("aria-busy",String(value)); });
  }
  function friendly(error) {
    const code = error && (error.code || error.status);
    if (!navigator.onLine) return "You appear to be offline. Check your connection and try again.";
    if (code === "invalid_credentials") return "Email or password is incorrect.";
    if (code === "email_not_confirmed") return "Please verify your email before signing in.";
    if (code === "user_already_exists") return "An account with these details may already exist. Try signing in.";
    if (code === "over_request_rate_limit" || code === 429) return "Too many attempts. Wait a little before trying again.";
    return (error && error.message) ? String(error.message).slice(0,180) : "Something went wrong. Please try again.";
  }
  function render() {
    const label=$("authHeaderLabel"), title=$("authModalTitle");
    if (!currentUser) {
      label.textContent="Sign In"; title.textContent="Sign In to BataiZW";
      $("authSignedOutView").classList.remove("hidden"); $("authSignedInView").classList.add("hidden");
      return;
    }
    const name = currentUser.user_metadata?.display_name || currentUser.email?.split("@")[0] || currentUser.phone || "BataiZW Member";
    label.textContent=name.split(" ")[0].slice(0,10); title.textContent="Your BataiZW Account";
    $("authSignedOutView").classList.add("hidden"); $("authSignedInView").classList.remove("hidden");
    $("authAvatarCircle").textContent=name.slice(0,2).toUpperCase();
    $("authUserName").textContent=name;
    $("authUserSub").textContent=currentUser.email || currentUser.phone || "Verified account";
    $("authProviderBadge").textContent="Authenticated by Supabase";
    $("authRecoveryBox").classList.add("hidden");
  }
  async function refreshSession() {
    if (!client) { render(); return; }
    try {
      const {data,error}=await client.auth.getSession();
      if(error) throw error;
      currentUser=data.session?.user || null;
      render();
    } catch(error) { console.error("BataiZW session restore failed",error); toast("Could not restore your sign-in. Please refresh."); }
  }
  function openModal() { render(); $("authModal").classList.remove("hidden"); if(window.lucide) lucide.createIcons(); }
  function closeModal() { $("authModal").classList.add("hidden"); }
  function validateEmail(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) && value.length<=254; }
  function validatePhone(value) { return /^\+[1-9]\d{7,14}$/.test(value); }
  function bind() {
    $("openAuthHeaderBtn")?.addEventListener("click",openModal);
    $("closeAuthModal")?.addEventListener("click",closeModal);
    $("continueGuestBtn")?.addEventListener("click",()=>{closeModal();toast("Continuing as guest. Account-only features remain protected.");});
    $("emailLoginForm")?.addEventListener("submit",async e=>{
      e.preventDefault(); const form=e.currentTarget; clearMessage("emailAuthMessage");
      const email=$("authEmailInput").value.trim().toLowerCase(), password=$("authPassInput").value;
      if(!validateEmail(email)||password.length<8){message("emailAuthMessage","Enter a valid email and a password of at least 8 characters.");return;}
      if(!client){message("emailAuthMessage","Secure authentication is not configured yet. Set up Supabase and reload this app.");return;}
      if(busy)return; busy=true;setBusy(form,true);
      try { const {data,error}=await client.auth.signInWithPassword({email,password}); if(error)throw error;currentUser=data.user;render();form.reset();closeModal();toast("Signed in successfully."); }
      catch(error){message("emailAuthMessage",friendly(error));}
      finally{busy=false;setBusy(form,false);}
    });
    $("privateSignupForm")?.addEventListener("submit",async e=>{
      e.preventDefault();const form=e.currentTarget,alias=$("privUsernameInput").value.trim(),email=$("privEmailInput").value.trim().toLowerCase(),p1=$("privPassInput").value,p2=$("privPassConfirm").value;
      const err=$("privSignupError");err.classList.add("hidden");
      if(!/^[a-zA-Z0-9_]{3,24}$/.test(alias)){message("privSignupError","Username must be 3–24 characters: letters, numbers or underscores only.");return;}
      if(!validateEmail(email)||p1.length<8||p1.length>72||p1!==p2){message("privSignupError",p1!==p2?"Passwords do not match.":"Enter a valid email and a password between 8 and 72 characters.");return;}
      if(!client){message("privSignupError","Secure account creation is not configured. Set up Supabase and reload.");return;}
      if(busy)return;busy=true;setBusy(form,true);
      try {const {data,error}=await client.auth.signUp({email,password:p1,options:{data:{display_name:alias},emailRedirectTo:location.origin+location.pathname}});if(error)throw error;
        form.reset();if(data.session){currentUser=data.user;render();toast("Account created successfully.");}else{message("privSignupError","Account request received. Check your email for the verification link.","success");}
      }catch(error){message("privSignupError",friendly(error));}
      finally{busy=false;setBusy(form,false);}
    });
    $("forgotPasswordBtn")?.addEventListener("click",async()=>{
      const email=$("authEmailInput").value.trim().toLowerCase();
      if(!validateEmail(email)){message("emailAuthMessage","Enter your account email first, then select Forgot password.");return;}
      if(!client){message("emailAuthMessage","Password recovery is unavailable until Supabase is configured.");return;}
      try{const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});if(error)throw error;message("emailAuthMessage","If an account exists, a password-reset link will be sent to its email address.","success");}
      catch(error){message("emailAuthMessage",friendly(error));}
    });
    $("waOtpForm")?.addEventListener("submit",async e=>{
      e.preventDefault();const form=e.currentTarget,phone=$("waPhoneInput").value.trim();
      if(!validatePhone(phone)){toast("Use international format, e.g. +263771234567.");return;}
      if(!client){toast("Phone verification requires Supabase configuration.");return;}
      if(busy)return;busy=true;setBusy(form,true);
      try{const {error}=await client.auth.signInWithOtp({phone,options:{shouldCreateUser:true}});if(error)throw error;otpPhone=phone;$("waOtpVerifyBox").classList.remove("hidden");toast("Verification code sent by SMS.");}
      catch(error){toast(friendly(error));}
      finally{busy=false;setBusy(form,false);}
    });
    $("verifyWaOtpBtn")?.addEventListener("click",async()=>{
      const token=$("waOtpInput").value.trim();
      if(!otpPhone||!/^\d{6}$/.test(token)){toast("Enter the 6-digit code sent to your phone.");return;}
      try{const {data,error}=await client.auth.verifyOtp({phone:otpPhone,token,type:"sms"});if(error)throw error;currentUser=data.user;render();closeModal();$("waOtpForm").reset();$("waOtpInput").value="";$("waOtpVerifyBox").classList.add("hidden");otpPhone="";toast("Phone verified. You are signed in.");}
      catch(error){toast(friendly(error));}
    });
    document.querySelectorAll(".social-login-btn").forEach(btn=>btn.addEventListener("click",async()=>{
      if(!client){toast("Social sign-in requires Supabase and provider setup.");return;}
      const provider=({Facebook:"facebook",Google:"google",X:"twitter",Telegram:""})[btn.dataset.socialProvider];
      if(!provider){toast("This provider is not supported by the current authentication configuration.");return;}
      try{const {error}=await client.auth.signInWithOAuth({provider,options:{redirectTo:location.origin+location.pathname}});if(error)throw error;}
      catch(error){toast(friendly(error));}
    }));
    $("signOutBtn")?.addEventListener("click",async()=>{
      if(!client)return;try{const {error}=await client.auth.signOut();if(error)throw error;currentUser=null;render();closeModal();toast("Signed out.");}catch(error){toast(friendly(error));}
    });
    $("authTabSignIn")?.addEventListener("click",()=>{
      $("authProvidersWrap").classList.remove("hidden");$("privateSignupForm").classList.add("hidden");
      $("authTabSignIn").className="py-1.5 text-[11px] font-bold rounded-lg bg-white text-[#0B5D3B] shadow-sm transition";
      $("authTabCreate").className="py-1.5 text-[11px] font-bold rounded-lg text-slate-600 transition";
    });
    $("authTabCreate")?.addEventListener("click",()=>{
      $("authProvidersWrap").classList.add("hidden");$("privateSignupForm").classList.remove("hidden");
      $("authTabCreate").className="py-1.5 text-[11px] font-bold rounded-lg bg-white text-[#0B5D3B] shadow-sm transition";
      $("authTabSignIn").className="py-1.5 text-[11px] font-bold rounded-lg text-slate-600 transition";
    });
    window.addEventListener("online",()=>toast("Connection restored."));
    window.addEventListener("offline",()=>toast("You are offline. Authentication needs an internet connection."));
  }
  if(ready){
    try{client=window.supabase.createClient(config.url,config.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});}
    catch(error){console.error("Supabase initialization failed",error);}
  }
  window.BataiZWAuth={isConfigured:ready,signOut:()=>client?.auth.signOut()};
  document.addEventListener("DOMContentLoaded",()=>{bind();refreshSession();});
  if(!ready)console.warn("BataiZW: Supabase Auth is not configured. Account sign-in and account-only operations are disabled; guest access remains available.");
})();
