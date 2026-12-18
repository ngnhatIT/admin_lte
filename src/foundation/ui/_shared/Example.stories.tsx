import type { Meta, StoryObj } from '@storybook/react-vite';

const meta = { title: 'Foundation/Sanity' } satisfies Meta;
export default meta;
export const Text: StoryObj = { render: () => <p className="text-text">Storybook chạy</p> };
