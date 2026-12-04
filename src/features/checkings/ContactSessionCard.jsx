import { HiOutlineEnvelope, HiOutlineTag } from "react-icons/hi2";

import { PRODUCT_STATES } from "@/utils/constants";

import Modal from "@/ui/Modal";
import Button from "@/ui/Button";
import ButtonGroup from "@/ui/ButtonGroup";
import DataBox from "@/ui/DataBox";
import DataItem from "@/ui/DataItem";
import Heading from "@/ui/Heading";
import Section from "@/ui/Section";
import Tag from "@/ui/Tag";

import CreateCheckingForm from "./CreateCheckingForm";
import GenerateCheckingMessage from "./GenerateCheckingMessage";

// Draft card shown for each product during a contact session.
// It reuses the existing contact workflow: generate a message, then register the contact.
function ContactSessionCard({ product, onClose }) {
  const { ean, name, brand, problem_description, state } = product;

  return (
    <>
      <DataBox>
        <Section>
          <Heading as="h2">{name || "Produit sans nom"}</Heading>
        </Section>

        <Section>
          <DataItem icon={<HiOutlineTag />} label="Code-barres :">
            {ean}
          </DataItem>
          <DataItem icon={<HiOutlineTag />} label="Marque :">
            {brand?.name || "--"}
          </DataItem>
          <DataItem icon={<HiOutlineTag />} label="État :">
            <Tag type={PRODUCT_STATES[state]?.color}>
              {PRODUCT_STATES[state]?.label}
            </Tag>
          </DataItem>
          <DataItem icon={<HiOutlineEnvelope />} label="Problèmes :">
            {problem_description || "--"}
          </DataItem>
        </Section>

        <Section>
          <Modal>
            <ButtonGroup $variation="end">
              <Modal.Open opens="generate-message">
                <Button $variation="warning">Générer un message</Button>
              </Modal.Open>
              <Modal.Open opens="register-contact">
                <Button $variation="warning">Marquer comme contacté</Button>
              </Modal.Open>
              <Button onClick={onClose}>Produit suivant</Button>
            </ButtonGroup>

            <Modal.Window name="generate-message">
              <GenerateCheckingMessage product={product} />
            </Modal.Window>

            <Modal.Window name="register-contact">
              <CreateCheckingForm product={product} onCloseModal={onClose} />
            </Modal.Window>
          </Modal>
        </Section>
      </DataBox>
    </>
  );
}

export default ContactSessionCard;
