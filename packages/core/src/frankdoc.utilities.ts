import { Attribute, Child, ElementClass, ElementProperty, EnumValue, FFDocJson } from './frankdoc.types';
import { ElementWithInfo } from './ff-doc-base';

type InheritedPropertiesExtras = {
  enums: Record<string, EnumValue>;
  parentElements: string[];
};

export type InheritedParentElementProperties<T> = {
  parentElementName: string;
  properties: Record<string, T>;
};

export type InheritedProperties = {
  attributesRequired: InheritedParentElementProperties<Attribute>[];
  attributesOptional: InheritedParentElementProperties<Attribute>[];
  parameters: Record<string, ElementProperty>;
  forwards: Record<string, ElementProperty>;
} & InheritedPropertiesExtras;

export type ElementClassWithInheritedProperties = ElementClass & InheritedPropertiesExtras;

export type ResolvedChild = Child & {
  implementedBy: ElementWithInfo[] | null;
};

export function findElement(elements: Record<string, ElementWithInfo>, name: string): ElementWithInfo | null {
  if (Object.keys(elements).length === 0) return null;
  const element = elements[name] ?? Object.values(elements).find((element) => element.className === name);
  if (element) return element;

  return null;
}

function filterUsedEnums(attributes: Record<string, Attribute>, enums: FFDocJson['enums']): Record<string, EnumValue> {
  const filteredEnums: Record<string, EnumValue> = {};
  for (const attribute of Object.values(attributes)) {
    if (!attribute.enum) continue;
    const enumType = enums[attribute.enum];
    if (enumType && !Object.hasOwn(filteredEnums, attribute.enum)) filteredEnums[attribute.enum] = enumType;
  }
  return filteredEnums;
}

export function groupAttributesByMandatory(attributes: Record<string, Attribute>): {
  required: Record<string, Attribute>;
  optional: Record<string, Attribute>;
} {
  return Object.entries(attributes).reduce<{
    required: Record<string, Attribute>;
    optional: Record<string, Attribute>;
  }>(
    (collection, [name, attribute]) => {
      collection[attribute.mandatory === true ? 'required' : 'optional'][name] = attribute;
      return collection;
    },
    { required: {}, optional: {} },
  );
}

export function getInheritedProperties(
  element: ElementClass,
  elements: FFDocJson['elements'],
  enums: FFDocJson['enums'],
): InheritedProperties {
  const initialInheritedProperties: InheritedProperties = {
    attributesRequired: [],
    attributesOptional: [],
    parameters: {},
    forwards: {},
    enums: {},
    parentElements: [],
  };

  if (!element.parent) return initialInheritedProperties;
  const parentElement = elements[element.parent];
  if (!parentElement) return initialInheritedProperties;

  const inheritedProperties = getInheritedProperties(parentElement, elements, enums);
  inheritedProperties.parentElements.unshift(parentElement.name);

  if (parentElement.attributes) {
    // ES2024 has the Object.groupBy function which could make this a lot better
    const { required: attributesRequired, optional: attributesOptional } = groupAttributesByMandatory(
      parentElement.attributes,
    );
    if (Object.values(attributesRequired).length > 0) {
      inheritedProperties.attributesRequired.unshift({
        parentElementName: parentElement.name,
        properties: attributesRequired,
      });
    }
    if (Object.values(attributesOptional).length > 0) {
      inheritedProperties.attributesOptional.unshift({
        parentElementName: parentElement.name,
        properties: attributesOptional,
      });
    }
    inheritedProperties.enums = { ...inheritedProperties.enums, ...filterUsedEnums(parentElement.attributes, enums) };
  }

  if (parentElement.parameters)
    inheritedProperties.parameters = { ...inheritedProperties.parameters, ...parentElement.parameters };

  if (parentElement.forwards)
    inheritedProperties.forwards = { ...inheritedProperties.forwards, ...parentElement.forwards };

  return inheritedProperties;
}

export function addInheritedPropertiesToElement(
  element: ElementClass,
  elements: FFDocJson['elements'],
  enums: FFDocJson['enums'],
): ElementClassWithInheritedProperties {
  const inheritedProperties = getInheritedProperties(element, elements, enums);
  return {
    ...element,
    parentElements: inheritedProperties.parentElements,
    attributes: {
      ...flattenInheritedParentElementProperties(inheritedProperties.attributesOptional),
      ...flattenInheritedParentElementProperties(inheritedProperties.attributesRequired),
      ...element.attributes,
    },
    forwards: { ...inheritedProperties.forwards, ...element.forwards },
    enums: inheritedProperties.enums,
  };
}

export function flattenInheritedParentElementProperties<T>(
  inheritedProperties: InheritedParentElementProperties<T>[],
): Record<string, T> {
  let flattenedProperties: Record<string, T> = {};
  for (const inheritedProperty of inheritedProperties) {
    flattenedProperties = { ...inheritedProperty.properties, ...flattenedProperties };
  }
  return flattenedProperties;
}

export function resolveInterfaceChildren(
  child: Child,
  types: FFDocJson['types'],
  elements: Record<string, ElementWithInfo>,
): ResolvedChild {
  const implementedByClassNames = types[child.type ?? ''];
  if (!implementedByClassNames) {
    return { ...child, implementedBy: null };
  }

  const implementedBy = implementedByClassNames
    .map((className) => findElement(elements, className))
    .filter((element): element is ElementWithInfo => element !== null);
  return {
    ...child,
    implementedBy,
  };
}
