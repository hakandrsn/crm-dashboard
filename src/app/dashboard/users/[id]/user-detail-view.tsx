"use client";

import { useUserControllerFindOne } from "@/api/generated";
import { UserResponseDto } from "@/api/generated.schemas";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Mail, Shield, User } from "lucide-react";
import { useRouter } from "next/navigation";

interface UserDetailViewProps {
  userId: string;
}

export function UserDetailView({ userId }: UserDetailViewProps) {
  const router = useRouter();
  const {
    data: response,
    isLoading,
    isError,
  } = useUserControllerFindOne(userId);

  // Orval generates a union type (Success | Error).
  // After isError/!user checks below, we safely narrow to UserResponseDto.
  const user = response as unknown as UserResponseDto | undefined;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-4">
          <div className="h-12 w-12 rounded-full bg-muted animate-pulse" />
          <div className="space-y-2">
            <div className="h-4 w-[200px] bg-muted animate-pulse rounded" />
            <div className="h-4 w-[150px] bg-muted animate-pulse rounded" />
          </div>
        </div>
        <div className="h-[200px] w-full bg-muted animate-pulse rounded-lg" />
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-4">
        <div className="text-destructive">Failed to load user details.</div>
        <Button variant="outline" onClick={() => router.back()}>
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Button
        variant="ghost"
        className="gap-2 pl-0 hover:bg-transparent hover:text-primary"
        onClick={() => router.back()}
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Users
      </Button>

      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="h-20 w-20 border-2 border-primary/10">
            <AvatarImage
              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`}
              alt={user.firstName}
            />
            <AvatarFallback className="text-lg">
              {user.firstName?.[0]}
              {user.lastName?.[0]}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">
              {user.firstName} {user.lastName}
            </h1>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Mail className="h-4 w-4" />
              <span>{user.email}</span>
            </div>
          </div>
        </div>
        <Badge
          variant={user.isActive ? "default" : "secondary"}
          className="text-sm px-4 py-1"
        >
          {user.isActive ? "Active" : "Inactive"}
        </Badge>
      </div>

      <Separator />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              Personal Information
            </CardTitle>
            <CardDescription>Basic details about the user</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="space-y-1">
                <span className="text-muted-foreground">First Name</span>
                <p className="font-medium">{user.firstName}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground">Last Name</span>
                <p className="font-medium">{user.lastName}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground">Email</span>
                <p className="font-medium">{user.email}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground">User ID</span>
                <p className="font-medium font-mono text-xs text-muted-foreground">
                  {user.id}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              Role & Permissions
            </CardTitle>
            <CardDescription>Access levels and restrictions</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-4">
              <div className="space-y-1">
                <span className="text-muted-foreground block mb-2">
                  Current Role
                </span>
                <Badge variant="outline" className="text-base px-4 py-2">
                  {user.role}
                </Badge>
              </div>
              {/* Future: Add permissions list here if available in API */}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
