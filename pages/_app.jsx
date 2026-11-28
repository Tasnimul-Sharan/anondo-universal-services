import "../styles/index.css";
import { useLenis } from "../Hooks/useLenis";
import Layout from "@/components/Layout";
import { Analytics } from "@vercel/analytics/react";

function MyApp({ Component, pageProps }) {
  useLenis(!Component.adminPage);

  if (Component.adminPage) {
    return (
      <>
        <Component {...pageProps} />
        <Analytics />
      </>
    );
  }

  return (
    <Layout>
      <Component {...pageProps} />
      <Analytics />
    </Layout>
  );
}

export default MyApp;
