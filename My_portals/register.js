import { auth, db } from "./firebase.js";
import { createUserWithEmailAndPassword, updateProfile } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { ref, set, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js";
const form=document.getElementById("registerForm"), msg=document.getElementById("message");
const show=(t,ok=false)=>{msg.textContent=t;msg.className="form-message "+(ok?"success":"error");};
form.addEventListener("submit",async e=>{
 e.preventDefault(); const name=document.getElementById("fullName").value.trim(),email=document.getElementById("email").value.trim(),phone=document.getElementById("phone").value.trim(),pass=document.getElementById("password").value,confirm=document.getElementById("confirmPassword").value;
 if(pass!==confirm)return show("Your passwords do not match.");
 const btn=form.querySelector("button");btn.disabled=true;btn.textContent="Creating account…";
 try{const cred=await createUserWithEmailAndPassword(auth,email,pass);await updateProfile(cred.user,{displayName:name});
 await set(ref(db,`users/${cred.user.uid}`),{fullName:name,email,phone,createdAt:Date.now(),role:"student"});
 const selectedProgramme=new URLSearchParams(location.search).get("programme");if(selectedProgramme)sessionStorage.setItem("gietechSelectedProgramme",selectedProgramme);location.href="application.html";
 }catch(err){show(err.message);}finally{btn.disabled=false;btn.textContent="Create account & continue";}
});
