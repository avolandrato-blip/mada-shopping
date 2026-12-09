import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Router as WouterRouter, Switch, useRoute } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";

function HomeRoute() {
  return <Home />;
}

function ProductRoute() {
  const [, params] = useRoute("/produit/:slug");
  return <Home productSlug={params?.slug} />;
}

function CategoryRoute() {
  const [, params] = useRoute("/categories/:slug");
  return <Home categorySlug={params?.slug} />;
}

function AppRouter() {
  const base =
    import.meta.env.BASE_URL === "/"
      ? "/"
      : import.meta.env.BASE_URL.replace(/\/$/, "");
  return (
    <WouterRouter base={base}>
      <Switch>
        <Route path="/" component={HomeRoute} />
        <Route path="/produit/:slug" component={ProductRoute} />
        <Route path="/categories/:slug" component={CategoryRoute} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </WouterRouter>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <AppRouter />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
