
"use server";

import { z } from "zod";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";


// Schema for login
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function login(values: z.infer<typeof loginSchema>) {
    // The actual sign-in is done on the client.
    // This action's primary role is to set the session cookie after client sign-in.
    // The redirect will be handled by the client upon successful session creation.
}


export async function logout() {
  cookies().delete("session");
  redirect("/login");
}
