import { useState, useCallback } from "react";
import styled from "styled-components";

import Button from "@/ui/Button";
import Heading from "@/ui/Heading";
import Spinner from "@/ui/Spinner";
import ValidatorProgress from "@/ui/ValidatorProgress";

import { useContactSessionProducts } from "./useContactSessionProducts";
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

// 3 phases managed by the "phase" state : setup -> contacting -> completed
function ContactSessionTool() {
  const [phase, setPhase] = useState("setup");
  const [selectedStates, setSelectedStates] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [productSnapshot, setProductSnapshot] = useState([]);

  const { isPending, products } = useContactSessionProducts(
    selectedStates,
    true,
  );

  // Shuffle to reduce collision risk when multiple contributors contact brands at the same time
  function handleStart(states) {
    const filtered =
      states.length > 0
        ? products?.filter((p) => states.includes(p.state)) || []
        : products || [];

    const shuffled = [...filtered];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    setSelectedStates(states);
    setProductSnapshot(shuffled);
    setCurrentIndex(0);
    setPhase("contacting");
  }

  const handleProductComplete = useCallback(() => {
    setCurrentIndex((prev) => {
      const next = prev + 1;
      if (next >= productSnapshot.length) {
        setPhase("completed");
        return prev;
      }
      return next;
    });
  }, [productSnapshot.length]);

  function handleSkip() {
    setCurrentIndex((prev) => {
      const next = prev + 1;
      if (next >= productSnapshot.length) {
        setPhase("completed");
        return prev;
      }
      return next;
    });
  }

  function handleQuit() {
    setPhase("setup");
    setCurrentIndex(0);
    setProductSnapshot([]);
    setSelectedStates([]);
  }

  if (phase === "setup") {
    if (isPending) return <Spinner />;
    return (
      <ContactSessionSetup
        onStart={handleStart}
        products={products}
        isPending={isPending}
      />
    );
  }

  if (phase === "completed") {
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

  const currentProduct = productSnapshot[currentIndex];

  if (!currentProduct) {
    setPhase("completed");
    return null;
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
