import Head from "expo-router/head";
import { Platform } from "react-native";

/** Names the browser tab. On iOS, `Head` needs a website address and crashes without one. */
export function PageTitle({ children }: { children: string }) {
  if (Platform.OS !== "web") return null;
  return (
    <Head>
      <title>{children}</title>
    </Head>
  );
}
