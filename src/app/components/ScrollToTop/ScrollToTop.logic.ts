import { useCallback, useState, type UIEvent } from "react";

const SHOW_AFTER_PX = 300;

export function useScrollToTop() {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  const handleScroll = useCallback((event: UIEvent<HTMLDivElement>) => {
    setIsVisible(event.currentTarget.scrollTop > SHOW_AFTER_PX);
  }, []);

  const scrollToTop = useCallback(() => {
    container?.scrollTo({ top: 0, behavior: "smooth" });
  }, [container]);

  return { setContainer, isVisible, handleScroll, scrollToTop };
}
