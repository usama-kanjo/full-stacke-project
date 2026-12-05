import type { Meta, StoryObj } from "@storybook/react";
import { AuthContext } from "@/context/AuthContext";
import { AuthTemplate } from "./AuthTemplate";

const mockAuthValue = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  isRestoring: false,
  login: async () => ({ status: "success", message: "", data: {} }),
  register: async () => ({ status: "success", message: "", data: {} }),
  verifyEmail: async () => ({ status: "success", message: "", data: {} }),
  resendCode: async () => ({ status: "success", message: "", data: {} }),
  logout: async () => {},
  setUser: () => {},
};

const meta: Meta<typeof AuthTemplate> = {
  title: "Templates/AuthTemplate",
  component: AuthTemplate,
  tags: ["autodocs"],
  decorators: [
    Story => (
      <AuthContext.Provider value={mockAuthValue}>
        <Story />
      </AuthContext.Provider>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof AuthTemplate>;

export const Default: Story = {};
