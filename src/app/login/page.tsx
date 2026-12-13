import AuthForm from "@/components/auth-form";
import { signInAction } from "@/app/actions";

export default function LoginPage() {
  return <AuthForm mode="login" action={signInAction} />;
}
