import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import prisma from "@/lib/prisma";
import { validEmail, usablePassword } from "@/lib/stockflow/account-policy";
import { takeAttempt } from "@/lib/stockflow/security-throttle";
import { DEMO_ID, DEMO_PROVIDER, isDemoEnabled } from "@/lib/stockflow/demo-policy";

// A valid bcrypt hash used only to make an unknown account perform a comparable
// password check. It is never used as an account credential.
const dummyHash="$2b$12$Xz94OQUQyuzRzTEXmXULneravTLluD5jkQgLjoy1PT0Epiie23XoC";
export const { handlers, auth, signIn, signOut } = NextAuth({
  session:{strategy:"jwt",maxAge:8*60*60},
  pages:{signIn:"/stockflow/login"},
  providers:[Credentials({
    credentials:{email:{label:"Email",type:"email"},password:{label:"Password",type:"password"}},
    async authorize(credentials){
      if(typeof credentials.email!=="string"||typeof credentials.password!=="string")return null;
      const email=credentials.email.trim().toLowerCase(),password=credentials.password;
      if(!validEmail(email)||!usablePassword(password))return null;
      if(!(await takeAttempt("login",email,10)))return null;
      const user=await prisma.user.findUnique({where:{email},select:{id:true,name:true,email:true,passwordHash:true,isActive:true,sessionVersion:true}});
      const matched=await compare(password,user?.passwordHash??dummyHash);
      if(!user||!matched||!user.isActive)return null;
      return {id:user.id,name:user.name,email:user.email,sessionVersion:user.sessionVersion};
    },
  }), Credentials({
    id: DEMO_PROVIDER,
    name: "Read-only demo",
    credentials: {},
    async authorize() {
      // This provider can only issue the restricted guest identity.
      if (!isDemoEnabled()) return null;
      return { id: DEMO_ID, name: "Demo visitor" };
    },
  })],
  callbacks:{
    jwt({token,user,account}){
      // Never accept a session version from a client session update.
      if(user){
        const authorized=user as typeof user & {sessionVersion?:number};
        const guest = account?.provider === DEMO_PROVIDER && user.id === DEMO_ID;
        token.stockflowDemo = guest;
        // A guest never receives database identity claims. Normal sign-in clears guest status.
        token.stockflowUserId = guest ? null : user.id;
        token.stockflowSessionVersion = guest ? null : authorized.sessionVersion;
      }
      return token;
    },
    session({session,token}){
      return {...session,stockflowDemo:token.stockflowDemo===true,stockflowUserId:typeof token.stockflowUserId==="string"?token.stockflowUserId:null,
        stockflowSessionVersion:typeof token.stockflowSessionVersion==="number"?token.stockflowSessionVersion:null};
    },
  },
});
