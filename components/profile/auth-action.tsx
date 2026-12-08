"use client";

import { useState } from "react";
import { FaSignInAlt, FaSignOutAlt } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
  DrawerClose,
} from "@/components/ui/drawer";

interface AuthActionProps {
  signedIn: boolean;
  signInAction: () => Promise<void>;
  signOutAction: () => Promise<void>;
}

export function AuthAction({
  signedIn,
  signInAction,
  signOutAction,
}: AuthActionProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant={signedIn ? "destructive" : "default"}
        size="icon"
        aria-label={signedIn ? "Sign out" : "Sign in"}
        title={signedIn ? "Sign out" : "Sign in"}
        onClick={() => setOpen(true)}
      >
        {signedIn ? (
          <FaSignOutAlt className="h-4 w-4" aria-hidden="true" />
        ) : (
          <FaSignInAlt className="h-4 w-4" aria-hidden="true" />
        )}
      </Button>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent>
          <div className="mx-auto w-full max-w-md px-6 py-4">
            <DrawerHeader className="px-0">
              <DrawerTitle>
                {signedIn ? "Sign out?" : "Sign in with Google"}
              </DrawerTitle>
              <DrawerDescription>
                {signedIn
                  ? "You will be signed out of this browser."
                  : "You are about to sign in with Google. You will be redirected to choose an account and authorize Weekends Plan."}
              </DrawerDescription>
            </DrawerHeader>

            <DrawerFooter className="px-0">
              <form action={signedIn ? signOutAction : signInAction}>
                <Button
                  type="submit"
                  variant={signedIn ? "destructive" : "default"}
                  className="w-full"
                >
                  {signedIn ? "Sign out" : "Continue with Google"}
                </Button>
              </form>
              <DrawerClose asChild>
                <Button variant="outline">Cancel</Button>
              </DrawerClose>
            </DrawerFooter>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
