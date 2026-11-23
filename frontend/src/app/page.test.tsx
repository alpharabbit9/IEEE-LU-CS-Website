import { render } from '@testing-library/react';
import HomePage from './page';

describe('HomePage', () => {
  it('renders no content yet: the layout owns <main>, sections arrive with their phases', () => {
    const { container } = render(<HomePage />);

    expect(container).toBeEmptyDOMElement();
  });
});
