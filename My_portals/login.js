import { auth } from "./firebase.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
const form=document.getElementById("loginForm"),msg=document.getElementById("message");
form.addEventListener("submit",async e=>{e.preventDefault();const b=form.querySelector("button");b.disabled=true;b.textContent="Signing in…";try{await signInWithEmailAndPassword(auth,document.getElementById("email").value.trim(),document.getElementById("password").value);location.href="dashboard.html";}catch(err){msg.textContent=err.message;msg.className="form-message error";}finally{b.disabled=false;b.textContent="Login to portal";}});
