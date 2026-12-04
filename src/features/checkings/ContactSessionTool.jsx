import { useState, useCallback, useEffect } from "react";
import styled from "styled-components";

import Button from "@/ui/Button";
import Heading from "@/ui/Heading";
import Spinner from "@/ui/Spinner";
import ValidatorProgress from "@/ui/ValidatorProgress";

import {
  useContactSessionProducts,
  useContactSessionCounts,
  matchesSessionFilters,
} from "./useContactSessionProducts";
import ContactSessionSetup from "./ContactSessionSetup";
import ContactSessionCard from "./ContactSessionCard";

const CompletedContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2.4rem;
  padding: 4.8rem 2.4rem;
  background-color: var(--color-grey-0);
  border: 1px solid var(--color-grey-100);
  border-radius: var(--border-radius-md);
  text-align: center;
`;

const CompletedText = styled.p`
  font-size: 1.6rem;
  color: var(--color-grey-600);
`;

const STORAGE_KEY = "contact-session";

// The session lives in sessionStorage so that navigating away (e.g. to the
// brand detail page) and coming back does not lose the current session.
function loadSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const { phase, currentIndex, productSnapshot } = JSON.parse(raw);
    if (
      phase === "contacting" &&
      Array.isArray(productSnapshot) &&
      productSnapshot.length > 0
    ) {
      return { phase, currentIndex, productSnapshot };
    }
  } catch {
    // corrupted storage: start fresh
  }
  return null;
}

// 3 phases managed by the "phase" state : setup -> contacting -> completed
function ContactSessionTool() {
  const [restored] = useState(loadSession);
  const [phase, setPhase] = useState(restored?.phase || "setup");
  const [currentIndex, setCurrentIndex] = useState(restored?.currentIndex || 0);
  const [productSnapshot, setProductSnapshot] = useState(
    restored?.productSnapshot || [],
  );

  useEffect(() => {
    if (phase === "contacting") {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ phase, currentIndex, productSnapshot }),
      );
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }, [phase, currentIndex, productSnapshot]);

  const { isPending, products } = useContactSessionProducts(true);
  const { counts } = useContactSessionCounts();

  // Shuffle to reduce collision risk when multiple contributors contact brands at the same time
  function handleStart(filters) {
    const filtered = products.filter((p) => matchesSessionFilters(p, filters));

    const shuffled = [...filtered];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    setProductSnapshot(shuffled);
    setCurrentIndex(0);
    setPhase("contacting");
  }

  const handleProductComplete = useCallback(() => {
    const next = currentIndex + 1;
    if (next >= productSnapshot.length) {
      setPhase("completed");
    } else {
      setCurrentIndex(next);
    }
  }, [currentIndex, productSnapshot.length]);

  function handleSkip() {
    const next = currentIndex + 1;
    if (next >= productSnapshot.length) {
      setPhase("completed");
    } else {
      setCurrentIndex(next);
    }
  }

  function handleQuit() {
    setPhase("setup");
    setCurrentIndex(0);
    setProductSnapshot([]);
  }

  if (phase === "setup") {
    if (isPending) return <Spinner />;
    return (
      <ContactSessionSetup
        onStart={handleStart}
        products={products}
        counts={counts}
        isPending={isPending}
      />
    );
  }

  const currentProduct = productSnapshot[currentIndex];
  const showCompleted =
    phase === "completed" || (phase === "contacting" && !currentProduct);

  if (showCompleted) {
    return (
      <CompletedContainer>
        <Heading as="h2">Session terminée</Heading>
        <CompletedText>
          La session est terminée. Merci infiniement pour votre contribution 💚
        </CompletedText>
        <Button onClick={handleQuit}>Retour</Button>
      </CompletedContainer>
    );
  }

  return (
    <>
      <ValidatorProgress
        current={currentIndex}
        total={productSnapshot.length}
        onSkip={handleSkip}
        onQuit={handleQuit}
        label="Produit"
      />
      <ContactSessionCard
        key={currentProduct.ean}
        product={currentProduct}
        onClose={handleProductComplete}
      />
    </>
  );
}

export default ContactSessionTool;
