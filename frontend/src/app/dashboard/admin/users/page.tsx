// src/app/dashboard/admin/users/page.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Flex,
  Text,
  Heading,
  SimpleGrid,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Button,
  Input,
  FormControl,
  FormLabel,
  Select,
  VStack,
  HStack,
  useToast,
  Badge,
  IconButton,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
} from "@chakra-ui/react";
import {
  AddIcon,
  EditIcon,
  DeleteIcon,
  SearchIcon,
  InfoIcon,
} from "@chakra-ui/icons";

import { DashboardHeader } from "../../../../components/ui/dashboard-header";
import DashboardSidebar from "../../../../components/ui/dashboard-sidebar";

// Define UserType interface
interface UserType {
  id: number;
  name: string;
  email: string;
  role: "student" | "teacher" | "admin";
  status: "active" | "inactive" | "suspended";
  department: string;
  joinDate: string;
  lastLogin: string;
}

// Base URL for your API - **IMPORTANT: Replace with your actual backend API URL**
const API_BASE_URL = "http://localhost:3001/api"; // Example: If your backend runs on port 3001

const roleOptions = ["All Roles", "student", "teacher", "admin"];
const statusOptions = ["All Status", "active", "inactive", "suspended"];
const departmentOptions = [
  "All Departments",
  "Computer Science",
  "Information Technology",
  "Software Engineering",
  "Data Science",
  "Cybersecurity",
];

export default function UsersPage() {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true); // New loading state

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState("All Roles");
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [selectedDepartment, setSelectedDepartment] =
    useState("All Departments");
  const [users, setUsers] = useState<UserType[]>([]); // Initialize as empty array

  // Modal states
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);

  // State for new user form
  const [newUserFormData, setNewUserFormData] = useState<
    Omit<UserType, "id" | "joinDate" | "lastLogin">
  >({
    name: "",
    email: "",
    role: "student",
    department: "Computer Science",
    status: "active",
  });

  // Fetch users from API
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/users`); // Your API endpoint for users
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data: UserType[] = await response.json();
      setUsers(data);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast({
        title: "Error",
        description: "Failed to fetch users. Please try again later.",
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // User authentication and authorization check
  useEffect(() => {
    const currentUser = localStorage.getItem("currentUser");
    if (!currentUser) {
      router.push("/auth/login");
      return;
    }

    try {
      const userData = JSON.parse(currentUser);
      if (userData.role !== "admin") {
        toast({
          title: "Access Denied",
          description: "You do not have permission to access this page.",
          status: "error",
          duration: 3000,
          isClosable: true,
        });
        router.push("/auth/login");
        return;
      }
      setUser(userData);
      fetchUsers(); // Fetch users only after successful authentication
    } catch (e) {
      console.error("Failed to parse user data from localStorage", e);
      router.push("/auth/login");
    }
  }, [router, toast, fetchUsers]);

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = selectedRole === "All Roles" || user.role === selectedRole;
    const matchesStatus =
      selectedStatus === "All Status" || user.status === selectedStatus;
    const matchesDepartment =
      selectedDepartment === "All Departments" ||
      user.department === selectedDepartment;
    return matchesSearch && matchesRole && matchesStatus && matchesDepartment;
  });

  const getRoleBadgeScheme = (role: string) => {
    switch (role) {
      case "admin":
        return "purple";
      case "teacher":
        return "blue";
      case "student":
        return "green";
      default:
        return "gray";
    }
  };

  const getStatusBadgeScheme = (status: string) => {
    switch (status) {
      case "active":
        return "green";
      case "inactive":
        return "gray";
      case "suspended":
        return "red";
      default:
        return "gray";
    }
  };

  const handleAddUser = async () => {
    if (
      !newUserFormData.name ||
      !newUserFormData.email ||
      !newUserFormData.role ||
      !newUserFormData.department
    ) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setLoading(true); // Set loading while adding user
    try {
      const response = await fetch(`${API_BASE_URL}/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Add authorization token if your API requires it
          // 'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          ...newUserFormData,
          joinDate: new Date().toISOString().split("T")[0],
          lastLogin: "Never",
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to add user.");
      }

      toast({
        title: "User Added",
        description: `User ${newUserFormData.name} has been added.`,
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      setNewUserFormData({
        name: "",
        email: "",
        role: "student",
        department: "Computer Science",
        status: "active",
      });
      setIsAddUserModalOpen(false);
      fetchUsers(); // Re-fetch users to update the list
    } catch (error: any) {
      console.error("Error adding user:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to add user.",
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (user: UserType) => {
    setEditingUser({ ...user });
    setIsEditUserModalOpen(true);
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;

    setLoading(true); // Set loading while updating user
    try {
      const response = await fetch(`${API_BASE_URL}/users/${editingUser.id}`, {
        method: "PUT", // or PATCH, depending on your API
        headers: {
          "Content-Type": "application/json",
          // Add authorization token if your API requires it
          // 'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(editingUser),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update user.");
      }

      toast({
        title: "User Updated",
        description: `User ${editingUser.name} has been updated.`,
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      setIsEditUserModalOpen(false);
      setEditingUser(null);
      fetchUsers(); // Re-fetch users to update the list
    } catch (error: any) {
      console.error("Error updating user:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update user.",
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: number) => {
    if (!confirm("Are you sure you want to delete this user?")) {
      return;
    }

    setLoading(true); // Set loading while deleting user
    try {
      const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
        method: "DELETE",
        headers: {
          // Add authorization token if your API requires it
          // 'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete user.");
      }

      toast({
        title: "User Deleted",
        description: "The user has been successfully deleted.",
        status: "info",
        duration: 3000,
        isClosable: true,
      });
      fetchUsers(); // Re-fetch users to update the list
    } catch (error: any) {
      console.error("Error deleting user:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete user.",
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const getUserStats = () => {
    const total = users.length;
    const active = users.filter((u) => u.status === "active").length;
    const students = users.filter((u) => u.role === "student").length;
    const teachers = users.filter((u) => u.role === "teacher").length;

    return { total, active, students, teachers };
  };

  const stats = getUserStats();

  if (!user || loading) {
    return (
      <Flex minH="100vh" align="center" justify="center">
        <Box
          className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"
          sx={{
            animation: "spin 1s linear infinite",
            borderRadius: "full",
            height: "8rem",
            width: "8rem",
            borderBottom: "2px solid var(--chakra-colors-blue-600)",
          }}
        ></Box>
      </Flex>
    );
  }

  return (
    <Flex minH="100vh" bg="gray.50">
      <DashboardSidebar
        role="admin"
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        onClose={() => setSidebarOpen(false)}
      />

      <Flex flex="1" direction="column" minW="0">
        <DashboardHeader
          userName={user.name}
          userRole={user.role}
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        />

        <Box p="6" flex="1">
          <Flex align="center" justify="space-between" mb="6">
            <Box>
              <Heading as="h1" size="xl" mb="2" color="gray.800">
                User Management
              </Heading>
              <Text color="gray.600">Manage system users and their permissions</Text>
            </Box>
            <Button
              leftIcon={<AddIcon />}
              colorScheme="blue"
              onClick={() => setIsAddUserModalOpen(true)}
            >
              Add User
            </Button>
          </Flex>

          {/* Stats Cards */}
          <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing="6" mb="8">
            <Box p="5" shadow="md" borderWidth="1px" borderRadius="lg">
              <Flex justify="space-between" align="center" mb="2">
                <Text fontSize="sm" fontWeight="medium" color="gray.600">
                  Total Users
                </Text>
                <InfoIcon color="gray.400" />
              </Flex>
              <Text fontSize="2xl" fontWeight="bold">
                {stats.total}
              </Text>
            </Box>

            <Box p="5" shadow="md" borderWidth="1px" borderRadius="lg">
              <Flex justify="space-between" align="center" mb="2">
                <Text fontSize="sm" fontWeight="medium" color="gray.600">
                  Active Users
                </Text>
                <InfoIcon color="green.600" />
              </Flex>
              <Text fontSize="2xl" fontWeight="bold" color="green.600">
                {stats.active}
              </Text>
              <Text fontSize="xs" color="gray.500">
                {stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : 0}% of
                total
              </Text>
            </Box>

            <Box p="5" shadow="md" borderWidth="1px" borderRadius="lg">
              <Flex justify="space-between" align="center" mb="2">
                <Text fontSize="sm" fontWeight="medium" color="gray.600">
                  Students
                </Text>
                <InfoIcon color="blue.600" />
              </Flex>
              <Text fontSize="2xl" fontWeight="bold" color="blue.600">
                {stats.students}
              </Text>
              <Text fontSize="xs" color="gray.500">
                {stats.total > 0 ? Math.round((stats.students / stats.total) * 100) : 0}% of
                users
              </Text>
            </Box>

            <Box p="5" shadow="md" borderWidth="1px" borderRadius="lg">
              <Flex justify="space-between" align="center" mb="2">
                <Text fontSize="sm" fontWeight="medium" color="gray.600">
                  Teachers
                </Text>
                <InfoIcon color="purple.600" />
              </Flex>
              <Text fontSize="2xl" fontWeight="bold" color="purple.600">
                {stats.teachers}
              </Text>
              <Text fontSize="xs" color="gray.500">
                {stats.total > 0 ? Math.round((stats.teachers / stats.total) * 100) : 0}% of
                users
              </Text>
            </Box>
          </SimpleGrid>

          {/* Filters */}
          <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg" mb="6">
            <Heading as="h3" size="md" mb="4">
              Filters
            </Heading>
            <Flex direction={{ base: "column", md: "row" }} gap="4">
              <Box flex="1" position="relative">
                <Input
                  pl="10"
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <SearchIcon
                  color="gray.400"
                  position="absolute"
                  left="3"
                  top="50%"
                  transform="translateY(-50%)"
                />
              </Box>
              <Select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                w={{ base: "full", md: "160px" }}
              >
                {roleOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
              <Select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                w={{ base: "full", md: "160px" }}
              >
                {statusOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
              <Select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                w={{ base: "full", md: "192px" }}
              >
                {departmentOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </Flex>
          </Box>

          {/* Users Table */}
          <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg">
            <Heading as="h3" size="md" mb="2">
              Users
            </Heading>
            <Text color="gray.600" mb="4">
              Showing {filteredUsers.length} of {users.length} users
            </Text>
            <TableContainer>
              <Table variant="simple">
                <Thead>
                  <Tr>
                    <Th>Name</Th>
                    <Th>Email</Th>
                    <Th>Role</Th>
                    <Th>Department</Th>
                    <Th>Status</Th>
                    <Th>Join Date</Th>
                    <Th>Last Login</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {filteredUsers.map((user) => (
                    <Tr key={user.id}>
                      <Td fontWeight="medium">{user.name}</Td>
                      <Td fontSize="sm" color="gray.600">
                        {user.email}
                      </Td>
                      <Td>
                        <Badge colorScheme={getRoleBadgeScheme(user.role)}>
                          {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                        </Badge>
                      </Td>
                      <Td fontSize="sm">{user.department}</Td>
                      <Td>
                        <Badge colorScheme={getStatusBadgeScheme(user.status)}>
                          {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                        </Badge>
                      </Td>
                      <Td fontSize="sm" color="gray.600">
                        {user.joinDate}
                      </Td>
                      <Td fontSize="sm" color="gray.600">
                        {user.lastLogin}
                      </Td>
                      <Td>
                        <HStack spacing="2">
                          <IconButton
                            aria-label="Edit user"
                            icon={<EditIcon />}
                            size="sm"
                            variant="outline"
                            colorScheme="blue"
                            onClick={() => handleEditClick(user)}
                          />
                          <IconButton
                            aria-label="Delete user"
                            icon={<DeleteIcon />}
                            size="sm"
                            variant="outline"
                            colorScheme="red"
                            onClick={() => handleDeleteUser(user.id)}
                          />
                        </HStack>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
          </Box>

          {/* Add User Modal */}
          <Modal isOpen={isAddUserModalOpen} onClose={() => setIsAddUserModalOpen(false)} isCentered>
            <ModalOverlay />
            <ModalContent>
              <ModalHeader>Add New User</ModalHeader>
              <ModalCloseButton />
              <ModalBody pb="6">
                <VStack spacing="4">
                  <FormControl isRequired>
                    <FormLabel>Name</FormLabel>
                    <Input
                      placeholder="Enter user's name"
                      value={newUserFormData.name}
                      onChange={(e) =>
                        setNewUserFormData({ ...newUserFormData, name: e.target.value })
                      }
                    />
                  </FormControl>
                  <FormControl isRequired>
                    <FormLabel>Email</FormLabel>
                    <Input
                      type="email"
                      placeholder="Enter user's email"
                      value={newUserFormData.email}
                      onChange={(e) =>
                        setNewUserFormData({ ...newUserFormData, email: e.target.value })
                      }
                    />
                  </FormControl>
                  <FormControl isRequired>
                    <FormLabel>Role</FormLabel>
                    <Select
                      value={newUserFormData.role}
                      onChange={(e) =>
                        setNewUserFormData({
                          ...newUserFormData,
                          role: e.target.value as UserType["role"],
                        })
                      }
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                      <option value="admin">Admin</option>
                    </Select>
                  </FormControl>
                  <FormControl isRequired>
                    <FormLabel>Department</FormLabel>
                    <Select
                      value={newUserFormData.department}
                      onChange={(e) =>
                        setNewUserFormData({
                          ...newUserFormData,
                          department: e.target.value,
                        })
                      }
                    >
                      {departmentOptions.slice(1).map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl isRequired>
                    <FormLabel>Status</FormLabel>
                    <Select
                      value={newUserFormData.status}
                      onChange={(e) =>
                        setNewUserFormData({
                          ...newUserFormData,
                          status: e.target.value as UserType["status"],
                        })
                      }
                    >
                      {statusOptions.slice(1).map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </Select>
                  </FormControl>
                </VStack>
              </ModalBody>
              <ModalFooter>
                <Button colorScheme="blue" mr="3" onClick={handleAddUser}>
                  Add User
                </Button>
                <Button variant="ghost" onClick={() => setIsAddUserModalOpen(false)}>
                  Cancel
                </Button>
              </ModalFooter>
            </ModalContent>
          </Modal>

          {/* Edit User Modal */}
          <Modal isOpen={isEditUserModalOpen} onClose={() => setIsEditUserModalOpen(false)} isCentered>
            <ModalOverlay />
            <ModalContent>
              <ModalHeader>Edit User</ModalHeader>
              <ModalCloseButton />
              <ModalBody pb="6">
                {editingUser && (
                  <VStack spacing="4">
                    <FormControl isRequired>
                      <FormLabel>Name</FormLabel>
                      <Input
                        value={editingUser.name}
                        onChange={(e) =>
                          setEditingUser({ ...editingUser, name: e.target.value })
                        }
                      />
                    </FormControl>
                    <FormControl isRequired>
                      <FormLabel>Email</FormLabel>
                      <Input
                        type="email"
                        value={editingUser.email}
                        onChange={(e) =>
                          setEditingUser({ ...editingUser, email: e.target.value })
                        }
                      />
                    </FormControl>
                    <FormControl isRequired>
                      <FormLabel>Role</FormLabel>
                      <Select
                        value={editingUser.role}
                        onChange={(e) =>
                          setEditingUser({ ...editingUser, role: e.target.value as UserType["role"] })
                        }
                      >
                        <option value="student">Student</option>
                        <option value="teacher">Teacher</option>
                        <option value="admin">Admin</option>
                      </Select>
                    </FormControl>
                    <FormControl isRequired>
                      <FormLabel>Department</FormLabel>
                      <Select
                        value={editingUser.department}
                        onChange={(e) =>
                          setEditingUser({
                            ...editingUser,
                            department: e.target.value,
                          })
                        }
                      >
                        {departmentOptions.slice(1).map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </Select>
                    </FormControl>
                    <FormControl isRequired>
                      <FormLabel>Status</FormLabel>
                      <Select
                        value={editingUser.status}
                        onChange={(e) =>
                          setEditingUser({ ...editingUser, status: e.target.value as UserType["status"] })
                        }
                      >
                        {statusOptions.slice(1).map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </Select>
                    </FormControl>
                  </VStack>
                )}
              </ModalBody>
              <ModalFooter>
                <Button colorScheme="blue" mr="3" onClick={handleUpdateUser}>
                  Update User
                </Button>
                <Button variant="ghost" onClick={() => setIsEditUserModalOpen(false)}>
                  Cancel
                </Button>
              </ModalFooter>
            </ModalContent>
          </Modal>
        </Box>
      </Flex>
    </Flex>
  );
}