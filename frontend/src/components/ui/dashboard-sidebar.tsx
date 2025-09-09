// src/components/ui/dashboard-sidebar.tsx
"use client";

import { Box, VStack, Flex, Text, IconButton, useBreakpointValue } from "@chakra-ui/react";
import { Home, Book, DollarSign, BarChart2, User, Menu, X, Users, Settings, Calendar } from "lucide-react"; // Calendar icon bhi import karein
import Link from "next/link";
import { usePathname } from "next/navigation";

interface DashboardSidebarProps {
  role: "student" | "teacher" | "admin";
  isOpen: boolean;
  onClose: () => void;
  onToggle: () => void;
}

const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  role,
  isOpen,
  onClose,
  onToggle,
}) => {
  const pathname = usePathname();
  const isMobile = useBreakpointValue({ base: true, md: false });

  const navItems = {
    student: [
      { name: "Dashboard", href: "/dashboard/student", icon: Home },
      { name: "Courses", href: "/dashboard/student/courses", icon: Book },
      { name: "Fees", href: "/dashboard/student/fees", icon: DollarSign },
      { name: "Performance", href: "/dashboard/student/performance", icon: BarChart2 },
      { name: "Timetable", href: "/dashboard/student/timetable", icon: Calendar }, // <--- Yeh line add karein
      { name: "Profile", href: "/dashboard/student/profile", icon: User },
    ],
    teacher: [
      { name: "Dashboard", href: "/dashboard/teacher", icon: Home },
      { name: "Timetable", href: "/dashboard/teacher/timetable", icon: Calendar }, // Agar teacher ke liye bhi timetable ka page hoga toh yahan Calendar icon use hoga
      { name: "Attendance", href: "/dashboard/teacher/attendance", icon: BarChart2 },
      { name: "Grades", href: "/dashboard/teacher/grades", icon: Book },
      { name: "Profile", href: "/dashboard/teacher/profile", icon: User },
    ],
    admin: [
      { name: "Dashboard", href: "/dashboard/admin", icon: Home },
      { name: "Users", href: "/dashboard/admin/users", icon: Users },
      { name: "Complaints", href: "/dashboard/admin/complaints", icon: Book },
      { name: "Reports", href: "/dashboard/admin/reports", icon: BarChart2 },
      { name: "Settings", href: "/dashboard/admin/settings", icon: Settings },
      { name: "Profile", href: "/dashboard/admin/profile", icon: User },
    ],
  };

  const currentNavItems = navItems[role] || [];

  return (
    <>
      {isMobile && isOpen && (
        <Box
          position="fixed"
          top="0"
          left="0"
          w="100vw"
          h="100vh"
          bg="blackAlpha.600"
          zIndex="overlay"
          onClick={onClose}
          display={{ base: "block", md: "none" }}
        />
      )}

      <Box
        as="nav"
        position={{ base: "fixed", md: "sticky" }}
        top={{ base: 0, md: 0 }}
        left={{ base: isOpen ? 0 : "-250px", md: 0 }}
        h="100vh"
        width={{ base: "250px", md: "200px" }}
        bg="blue.800"
        color="white"
        p="4"
        shadow="md"
        transition="left 0.3s ease-in-out"
        zIndex={{ base: "modal", md: "auto" }}
        display="flex"
        flexDirection="column"
      >
        {isMobile && (
          <Flex justify="flex-end" mb="4">
            <IconButton
              icon={<X size={20} />}
              onClick={onClose}
              variant="ghost"
              colorScheme="whiteAlpha"
              aria-label="Close sidebar"
            />
          </Flex>
        )}

        <Flex align="center" mb="8" px="2">
          <Text fontSize="2xl" fontWeight="bold">
            EduTrack2
          </Text>
        </Flex>

        <VStack spacing="3" align="stretch">
          {currentNavItems.map((item) => (
            <Link key={item.name} href={item.href} passHref legacyBehavior>
              <Flex
                as="a"
                align="center"
                p="3"
                borderRadius="md"
                _hover={{ bg: "blue.700" }}
                bg={pathname === item.href ? "blue.700" : "transparent"}
                onClick={isMobile ? onClose : undefined}
              >
                <Box as={item.icon} size={20} mr="3" />
                <Text fontSize="md" fontWeight="medium">
                  {item.name}
                </Text>
              </Flex>
            </Link>
          ))}
        </VStack>

        <Box flex="1" />
      </Box>
    </>
  );
};

export default DashboardSidebar;