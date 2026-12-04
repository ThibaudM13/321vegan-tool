import { useNavigate } from "react-router-dom";
import {
  HiAtSymbol,
  HiArrowTopRightOnSquare,
  HiOutlineExclamationTriangle,
  HiOutlineTag,
} from "react-icons/hi2";

import { PRODUCT_STATES, PRODUCT_TYPES, S3_STORAGE_URL } from "@/utils/constants";

import Modal from "@/ui/Modal";
import Button from "@/ui/Button";
import ButtonGroup from "@/ui/ButtonGroup";
import DataBox from "@/ui/DataBox";
import Heading from "@/ui/Heading";
import ImageZoom from "@/ui/ImageZoom";
import NoDataItem from "@/ui/NoDataItem";
import Section from "@/ui/Section";
import Tag from "@/ui/Tag";

import styled from "styled-components";

import ProductHistory from "@/features/products/ProductHistory";
import CreateCheckingForm from "./CreateCheckingForm";
import CheckingTable from "./CheckingTable";
import GenerateCheckingMessage from "./GenerateCheckingMessage";

const CardHeader = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 1.6rem;
`;

const CardBody = styled.div`
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 3.2rem;
  align-items: start;
`;

const DetailList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
`;

const Detail = styled.div`
  display: grid;
  grid-template-columns: 16rem 1fr;
  align-items: center;
  gap: 1.2rem;
`;

const DetailLabel = styled.span`
  display: flex;
  align-items: center;
  gap: 0.8rem;
  font-weight: 500;

  & svg {
    width: 2rem;
    height: 2rem;
    color: var(--color-brand-600);
  }
`;

const BrandLine = styled.div`
  display: flex;
  align-items: center;
  gap: 1.2rem;

  & a {
    display: inline-flex;
    color: var(--color-brand-600);
  }
`;

const BrandLink = styled.button`
  font-weight: 600;
  color: var(--color-brand-600);
  text-decoration: underline;
`;

// Card shown for each product during a contact session.
// It reuses the existing contact workflow: generate a message, then register the contact.
function ContactSessionCard({ product, onClose }) {
  const navigate = useNavigate();
  const {
    id: productId,
    ean,
    name,
    image,
    brand,
    problem_description,
    state,
    product_type,
    checkings,
  } = product;

  return (
    <DataBox>
      <Section>
        <CardHeader>
          <Heading as="h2">{name || "Produit sans nom"}</Heading>
          <Tag type={PRODUCT_TYPES[product_type]?.color}>
            {PRODUCT_TYPES[product_type]?.label}
          </Tag>
          <Tag type={PRODUCT_STATES[state]?.color}>
            {PRODUCT_STATES[state]?.label}
          </Tag>
        </CardHeader>
      </Section>

      <Section>
        <CardBody>
          {image && (
            <ImageZoom src={`${S3_STORAGE_URL}/${image}`} height={80} width={80} />
          )}

          <DetailList>
            <Detail>
              <DetailLabel>
                <HiOutlineTag /> Code-barres
              </DetailLabel>
              <span>{ean}</span>
            </Detail>

            <Detail>
              <DetailLabel>
                <HiOutlineTag /> Marque
              </DetailLabel>
              {brand ? (
                <BrandLine>
                  <BrandLink onClick={() => navigate(`/brands/${brand.id}`)}>
                    {brand.name}
                  </BrandLink>
                  {brand.root_email && (
                    <a href={`mailto:${brand.root_email}`} title={brand.root_email}>
                      <HiAtSymbol />
                    </a>
                  )}
                  {brand.root_contact_form_url && (
                    <a
                      href={brand.root_contact_form_url}
                      target="_blank"
                      rel="noreferrer"
                      title="Ouvrir le formulaire de contact"
                    >
                      <HiArrowTopRightOnSquare />
                    </a>
                  )}
                </BrandLine>
              ) : (
                <NoDataItem>Inconnue</NoDataItem>
              )}
            </Detail>

            <Detail>
              <DetailLabel>
                <HiOutlineExclamationTriangle /> Problèmes
              </DetailLabel>
              <span>{problem_description || <NoDataItem>--</NoDataItem>}</span>
            </Detail>
          </DetailList>
        </CardBody>
      </Section>

      {checkings?.length > 0 && (
        <Section>
          <Heading as="h3">Prises de contact</Heading>
          <CheckingTable checkings={checkings} product={product} />
        </Section>
      )}

      <Section>
        <Heading as="h3">Historique des modifications</Heading>
        <ProductHistory productId={productId} />
      </Section>

      <Section>
        <Modal>
          <ButtonGroup $variation="end">
            <Modal.Open opens="generate-message">
              <Button $variation="warning">Générer un message</Button>
            </Modal.Open>
            {brand?.root_contact_form_url && (
              <a
                href={brand.root_contact_form_url}
                target="_blank"
                rel="noreferrer"
              >
                <Button $variation="secondary">Ouvrir le formulaire</Button>
              </a>
            )}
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
  );
}

export default ContactSessionCard;
