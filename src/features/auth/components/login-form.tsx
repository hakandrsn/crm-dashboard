"use client";

import Cookies from "js-cookie";
import { AxiosError } from "axios";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useAuthControllerLogin } from "@/api/generated";
import { AuthResponseDto } from "@/api/generated.schemas";
import { LoginFormValues, loginSchema } from "../schemas/auth-schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

const TOKEN_COOKIE_OPTIONS = {
  expires: 7,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
};

export function LoginForm() {
  const router = useRouter();
  const [globalError, setGlobalError] = useState<string | null>(null);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const { mutate: login, isPending } = useAuthControllerLogin({
    mutation: {
      onSuccess: (data) => {
        // Backend wraps response in { success, data: AuthResponseDto, timestamp }
        const wrapped = data as unknown as {
          success: boolean;
          data: AuthResponseDto;
        };
        const responseData =
          wrapped.data ?? (data as unknown as AuthResponseDto);

        if (!responseData.accessToken) {
          console.error("Login successful but no access token received", data);
          toast.error("Login failed: Invalid server response");
          return;
        }

        // Save both tokens
        Cookies.set(
          "accessToken",
          responseData.accessToken,
          TOKEN_COOKIE_OPTIONS,
        );
        Cookies.set(
          "refreshToken",
          responseData.refreshToken,
          TOKEN_COOKIE_OPTIONS,
        );

        // Role-based redirection & Company Cookie
        const user = responseData.user;
        if (user.role === "super_admin") {
          toast.success("Giriş başarılı", {
            description: "Şirket seçimine yönlendiriliyorsunuz...",
          });
          router.push("/select-company");
        } else {
          // Regular users: Set company cookie if exists
          if (user.companyId) {
            // companyId might be an object or string depending on schema/population
            // We assume ID string for cookie. If object, take .id
            const companyIdStr =
              typeof user.companyId === "string"
                ? user.companyId
                : (user.companyId as any)?.id;

            if (companyIdStr) {
              Cookies.set("companyId", companyIdStr, {
                expires: 7,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
              });
            }
          }

          toast.success("Giriş başarılı", {
            description: "Dashboard'a yönlendiriliyorsunuz...",
          });
          router.push("/dashboard");
        }
        router.refresh();
      },
      onError: (error: AxiosError<unknown>) => {
        const errorData = error.response?.data as {
          message: string | string[];
        };

        // Handle Validation Errors
        if (errorData?.message && Array.isArray(errorData.message)) {
          errorData.message.forEach((msg: string) => {
            if (msg.toLowerCase().includes("email")) {
              form.setError("email", { message: msg });
            } else if (msg.toLowerCase().includes("password")) {
              form.setError("password", { message: msg });
            } else {
              setGlobalError((prev) => (prev ? `${prev}, ${msg}` : msg));
            }
          });
        } else if (errorData?.message) {
          setGlobalError(
            Array.isArray(errorData.message)
              ? errorData.message.join(", ")
              : errorData.message,
          );
        } else {
          setGlobalError("An unexpected error occurred. Please try again.");
        }
      },
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    setGlobalError(null);
    login({ data: values });
  };

  return (
    <Card className="w-full max-w-md backdrop-blur-md bg-white/10 border-white/20 shadow-2xl animate-in fade-in zoom-in duration-500">
      <CardHeader className="space-y-1 text-center">
        <CardTitle className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-purple-600 bg-clip-text text-transparent">
          Welcome Back
        </CardTitle>
        <CardDescription className="text-gray-400">
          Enter your credentials to access your account
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {globalError && (
              <div className="p-3 text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-md flex items-center gap-2">
                <AlertCircle size={16} />
                {globalError}
              </div>
            )}

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-200">Email</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="name@example.com"
                      type="email"
                      autoCapitalize="none"
                      autoComplete="email"
                      autoCorrect="off"
                      disabled={isPending}
                      className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus-visible:ring-blue-500 focus-visible:border-blue-500"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-red-400" />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-200">Password</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="••••••••"
                      type="password"
                      autoComplete="current-password"
                      disabled={isPending}
                      className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus-visible:ring-blue-500 focus-visible:border-blue-500"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-red-400" />
                </FormItem>
              )}
            />

            <Button
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold transition-all duration-300 shadow-lg hover:shadow-blue-500/25"
              type="submit"
              disabled={isPending}
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sign In
            </Button>
          </form>
        </Form>
      </CardContent>
      <CardFooter className="flex flex-col gap-2 text-center text-sm text-gray-400">
        <div className="text-xs">
          By clicking continue, you agree to our{" "}
          <span className="underline hover:text-white cursor-pointer">
            Terms of Service
          </span>{" "}
          and{" "}
          <span className="underline hover:text-white cursor-pointer">
            Privacy Policy
          </span>
          .
        </div>
      </CardFooter>
    </Card>
  );
}
