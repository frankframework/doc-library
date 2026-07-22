import { useFFDoc, useJavadocTransform } from '@frankframework/doc-library-react';
import type { Elements, ElementDetails } from '@frankframework/doc-library-core';
import type { JSX } from 'react';

export default function Home(): JSX.Element {
  const { elements } = useFFDoc();

  return (
    <>
      <div className="text-center p-4">
        <h1 className="text-2xl">Hello</h1>
      </div>
      <div className="p-4">
        <h2 className="text-2xl">Elements</h2>
        {Object.entries(elements ?? {}).map((elementEntry) => (
          <ShowElement key={elementEntry[0]} elementEntry={elementEntry} elements={elements!} />
        ))}
      </div>
    </>
  );
}

function ShowElement({
  elementEntry,
  elements,
}: {
  elementEntry: [string, ElementDetails];
  elements: Elements;
}): JSX.Element {
  const [elementName, element] = elementEntry;
  const description = useJavadocTransform(element.description ?? '', elements);

  return (
    <div className="py-2">
      <h3 className="text-lg">{elementName}</h3>
      <p dangerouslySetInnerHTML={description}></p>
    </div>
  );
}
