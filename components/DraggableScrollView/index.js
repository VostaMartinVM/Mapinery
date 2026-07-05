import React, {useRef, useEffect} from "react";
import {ScrollView, Platform} from "react-native";

// Horizontal ScrollView that can also be scrolled with the mouse on web:
// click-drag to pan (with a click-suppression guard so drags don't trigger
// chip presses) and mouse-wheel support. On native it's a plain ScrollView.
export default function DraggableScrollView({children, ...props}) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const node = scrollRef.current?.getScrollableNode?.();
    if (!node) return;

    let isDown = false;
    let dragged = false;
    let startX = 0;
    let startScrollLeft = 0;

    const onMouseDown = (e) => {
      isDown = true;
      dragged = false;
      startX = e.pageX;
      startScrollLeft = node.scrollLeft;
    };

    const onMouseMove = (e) => {
      if (!isDown) return;
      const dx = e.pageX - startX;
      if (Math.abs(dx) > 5) dragged = true;
      if (dragged) {
        node.scrollLeft = startScrollLeft - dx;
        e.preventDefault();
      }
    };

    const onMouseUp = () => {
      isDown = false;
      // Keep the dragged flag alive until after the click event dispatches
      setTimeout(() => {
        dragged = false;
      }, 0);
    };

    // Swallow the click that follows a drag so buttons inside don't fire
    const onClickCapture = (e) => {
      if (dragged) {
        e.stopPropagation();
        e.preventDefault();
      }
    };

    // Let a plain vertical wheel scroll the row horizontally
    const onWheel = (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        node.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    };

    node.style.cursor = "grab";
    node.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    node.addEventListener("click", onClickCapture, true);
    node.addEventListener("wheel", onWheel, {passive: false});

    return () => {
      node.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      node.removeEventListener("click", onClickCapture, true);
      node.removeEventListener("wheel", onWheel);
    };
  }, []);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      {...props}
    >
      {children}
    </ScrollView>
  );
}
