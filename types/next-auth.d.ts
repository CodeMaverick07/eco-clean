import { Role } from "@prisma/client"
import NextAuth, { DefaultSession } from "next-auth"

declare module "next-auth" {
    interface Session {
        user: {
            id: string
            role: Role
            points: number
        } & DefaultSession["user"]
    }

    interface User {
        role: Role
        points: number
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id: string
        role: Role
        points: number
    }
}
