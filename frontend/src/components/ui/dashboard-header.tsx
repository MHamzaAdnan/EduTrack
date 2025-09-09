// src/components/ui/dashboard-header.tsx
"use client";

import {
  Flex,
  Box,
  Text,
  Avatar,
  AvatarBadge,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  MenuDivider,
  IconButton,
  Spacer,
  useBreakpointValue,
} from "@chakra-ui/react";
import { LogOut, Menu as MenuIcon, User } from "lucide-react"; // 'Settings' icon ko remove kar diya gaya hai
import { useRouter } from "next/navigation";

interface DashboardHeaderProps {
  userName: string;
  userRole: string;
  userSpecialization?: string;
  onMenuToggle: () => void;
}

export function DashboardHeader({
  userName,
  userRole,
  userSpecialization,
  onMenuToggle,
}: DashboardHeaderProps) {
  const router = useRouter();
  const isMobile = useBreakpointValue({ base: true, md: false });

  const handleLogout = () => {
    localStorage.removeItem("currentUser");
    // ****** Yahan confirm karein ke yehi link hai ******
    router.push("/auth/login"); // <-- Logout par user ko login page par redirect karein
    // ************************************************
  };

  return (
    <Flex
      as="header"
      width="100%"
      p={{ base: 4, md: 6 }}
      bg="white"
      borderBottom="1px"
      borderColor="gray.200"
      align="center"
      justify="space-between"
      shadow="sm"
    >
      {isMobile && (
        <IconButton
          icon={<MenuIcon size={24} />}
          onClick={onMenuToggle}
          variant="ghost"
          colorScheme="gray"
          aria-label="Open sidebar"
          mr="4"
        />
      )}

      <Text fontSize={{ base: "lg", md: "xl" }} fontWeight="bold" color="blue.800" flexGrow={1} display={{ base: "none", md: "block" }}>
         {userRole.charAt(0).toUpperCase() + userRole.slice(1)} Dashboard
      </Text>
      {isMobile && <Text fontSize="lg" fontWeight="bold" color="blue.800">Dashboard</Text>}

      <Spacer display={{base: "none", md: "block"}}/>

      <Flex align="center">
        <Menu>
          <MenuButton as={Avatar} size="md" name={userName} cursor="pointer">
            <AvatarBadge boxSize="1em" bg="green.500" />
          </MenuButton>
          <MenuList>
            <MenuItem closeOnSelect={false}>
              <Box>
                <Text fontWeight="semibold">{userName}</Text>
                <Text fontSize="sm" color="gray.500">{userRole.charAt(0).toUpperCase() + userRole.slice(1)}</Text>
                {userSpecialization && (
                  <Text fontSize="xs" color="gray.400">
                    {userSpecialization}
                  </Text>
                )}
              </Box>
            </MenuItem>
            <MenuDivider />
            <MenuItem icon={<User size={16} />} onClick={() => router.push(`/dashboard/${userRole}/profile`)}>
              My Profile
            </MenuItem>
            <MenuDivider />
            <MenuItem icon={<LogOut size={16} />} onClick={handleLogout}>
              Logout
            </MenuItem>
          </MenuList>
        </Menu>
      </Flex>
    </Flex>
  );
}