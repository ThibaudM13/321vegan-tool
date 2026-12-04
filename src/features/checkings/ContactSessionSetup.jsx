import { useState } from "react";

import { PRODUCT_STATES } from "@/utils/constants";

import Button from "@/ui/Button";
import Checkbox from "@/ui/Checkbox";
import Heading from "@/ui/Heading";
import Tag from "@/ui/Tag";

import styled from "styled-components";

const SetupContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2.4rem;
  padding: 2.4rem;
  background-color: var(--color-grey-0);
  border: 1px solid var(--color-grey-100);
  border-radius: var(--border-radius-md);
`;

const StateList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
`;

const StateItem = styled.div`
  display: flex;
  align-items: center;
  gap: 1.2rem;
`;

const CountText = styled.p`
  font-size: 1.4rem;
  color: var(--color-grey-500);
`;

const SESSION_STATES = ["NEED_CONTACT", "WAITING_BRAND_REPLY"];

// Same idea as the product ValidatorSetup: pick the contact states to work on.
// It also shows the count of products for each state, and the total count of products in the session.
function ContactSessionSetup({
  onStart,
  products,
  isPending,
  title = "Session de contact des marques",
  actionLabel = "Commencer la session",
  countLabel = "à contacter",
}) {
  const [selectedStates, setSelectedStates] = useState([]);

  function handleToggle(state) {
    setSelectedStates((prev) =>
      prev.includes(state)
        ? prev.filter((s) => s !== state)
        : [...prev, state],
    );
  }

  const filteredCount =
    selectedStates.length > 0
      ? products?.filter((p) => selectedStates.includes(p.state)).length || 0
      : products?.length || 0;

  return (
    <SetupContainer>
      <Heading as="h2">{title}</Heading>
      <p>
        Sélectionnez les états des produits que vous souhaitez contacter. Les
        produits seront présentés un par un. <br />
        Si aucun état n'est sélectionné, tous les produits seront inclus dans
        la session. <br />
        Merci pour votre contribution ! 💚
      </p>

      <StateList>
        {SESSION_STATES.map((key) => {
          const { color, label } = PRODUCT_STATES[key];
          const count = products?.filter((p) => p.state === key).length || 0;
          return (
            <StateItem key={key}>
              <Checkbox
                name={`state-${key}`}
                checked={selectedStates.includes(key)}
                onChange={() => handleToggle(key)}
                disabled={count <= 0}
              >
                <Tag type={color}>{label}</Tag>
                <CountText>({count})</CountText>
              </Checkbox>
            </StateItem>
          );
        })}
      </StateList>

      <CountText>
        {filteredCount} produit{filteredCount !== 1 ? "s" : ""} {countLabel}
      </CountText>

      <Button
        onClick={() => onStart(selectedStates)}
        disabled={filteredCount === 0 || isPending}
      >
        {actionLabel}
      </Button>
    </SetupContainer>
  );
}

export default ContactSessionSetup;
