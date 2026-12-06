import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useRoute } from "wouter";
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

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomeRoute} />
      <Route path="/produit/:slug" component={ProductRoute} />
      <Route path="/categories/:slug" component={CategoryRoute} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
