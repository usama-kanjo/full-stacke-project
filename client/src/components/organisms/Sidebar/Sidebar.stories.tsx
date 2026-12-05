import type { Meta, StoryObj } from "@storybook/react";
import { AuthContext } from "@/context/AuthContext";
import { Sidebar } from "./Sidebar";

const loggedInUser = {
  id: 1,
  email: "doctor@example.com",
  isVerified: true,
  isProfileComplete: true,
  role: "DENTIST" as const,
};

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

const meta: Meta<typeof Sidebar> = {
  title: "Organisms/Sidebar",
  component: Sidebar,
  tags: ["autodocs"],
  parameters: {
    nextjs: {
      navigation: {
        pathname: "/dashboard",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof Sidebar>;

export const Dentist: Story = {
  decorators: [
    Story => (
      <AuthContext.Provider value={{ ...mockAuthValue, user: { ...loggedInUser, role: "DENTIST" }, isAuthenticated: true }}>
        <Story />
      </AuthContext.Provider>
    ),
  ],
};

export const Technician: Story = {
  decorators: [
    Story => (
      <AuthContext.Provider value={{ ...mockAuthValue, user: { ...loggedInUser, role: "LAB_TECHNICIAN" }, isAuthenticated: true }}>
        <Story />
      </AuthContext.Provider>
    ),
  ],
};
