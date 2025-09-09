// D:\ICT_Final\EduTrack\frontend\src\app\dashboard\admin\page.tsx
"use client";

import { useState, useEffect } from "react";
import {
  Box,
  Flex,
  Text,
  Heading,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatArrow,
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
  Link as ChakraLink,
  Badge,
  IconButton,
} from "@chakra-ui/react";
import {
  AddIcon,
  EditIcon,
  DeleteIcon,
  CheckCircleIcon,
  WarningIcon,
  InfoIcon,
} from "@chakra-ui/icons";
import { DashboardHeader } from "../../../components/ui/dashboard-header";
import DashboardSidebar from "../../../components/ui/dashboard-sidebar";
import { useSearchParams, useRouter } from "next/navigation";

// Define a type for your user structure (from backend)
interface User {
  _id: string; // Use _id as per your backend
  name: string;
  email: string;
  role: string;
  // Add other fields as they come from your backend, e.g., studentId, employeeId, etc.
}

// Dummy Data (we will replace users with fetched data)
const dummyComplaints = [
  { id: 1, student: "Ahmed Raza", type: "Academics", status: "Pending" },
  { id: 2, student: "Fatima Noor", type: "Facilities", status: "Resolved" },
];

const dummyFeeRecords = [
  { id: 1, student: "Ali Ahmed", amount: 15000, status: "Paid" },
  { id: 2, student: "Sara Khan", amount: 12000, status: "Pending" },
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);

  // --- NEW: State to store actual users ---
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [errorUsers, setErrorUsers] = useState<string | null>(null);
  // ----------------------------------------

  const tabMap: { [key: string]: number } = {
    overview: 0,
    users: 1,
    fees: 2,
    complaints: 3,
  };

  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (hash && tabMap.hasOwnProperty(hash)) {
      setTabIndex(tabMap[hash]);
    } else {
      setTabIndex(0);
    }

    const handleHashChange = () => {
      const currentHash = window.location.hash.replace("#", "");
      if (currentHash && tabMap.hasOwnProperty(currentHash)) {
        setTabIndex(tabMap[currentHash]);
      } else {
        setTabIndex(0);
      }
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [searchParams]);

  const handleTabChange = (index: number) => {
    const hash = Object.keys(tabMap).find((key) => tabMap[key] === index);
    if (hash) {
      window.location.hash = hash;
    }
    setTabIndex(index);
  };

  const handleSidebarToggle = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const handleSidebarClose = () => {
    setIsSidebarOpen(false);
  };

  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "", // Add password field for new user creation
    role: "student",
  });

  const handleAddUser = async () => { // Made async
    try {
      // You'll need to send a token for admin access
      const token = localStorage.getItem('userToken'); // Assuming you store token in localStorage
      if (!token) {
        toast({
          title: "Not Authenticated",
          description: "Please login as an admin to add users.",
          status: "error",
          duration: 3000,
          isClosable: true,
        });
        return;
      }

      const response = await fetch('http://localhost:5000/api/users', { // Use /api/users for add user (as per backend userRoutes.js)
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // Send the token
        },
        body: JSON.stringify(newUser),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to add user');
      }

      const addedUserData = await response.json();
      console.log("User added:", addedUserData.user);

      toast({
        title: "User Added",
        description: `User ${newUser.name} has been added.`,
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      setNewUser({ name: "", email: "", password: "", role: "student" }); // Clear form
      fetchUsers(); // Refresh the user list after adding a new user!

    } catch (error: any) {
      console.error("Error adding user:", error.message);
      toast({
        title: "Error Adding User",
        description: error.message || "An error occurred.",
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    }
  };

  // --- NEW: Function to fetch users ---
  const fetchUsers = async () => {
    setLoadingUsers(true);
    setErrorUsers(null);
    try {
      // You'll need to send a token for admin access
      const token = localStorage.getItem('userToken'); // Assuming you store token in localStorage
      if (!token) {
        throw new Error("User not authenticated. Please log in as an admin.");
      }

      const response = await fetch('http://localhost:5000/api/users', { // Backend's GET /api/users endpoint
        headers: {
          'Authorization': `Bearer ${token}` // Send the token
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch users');
      }

      const data: User[] = await response.json();
      setUsers(data); // Set the fetched users
    } catch (error: any) {
      console.error("Error fetching users:", error);
      setErrorUsers(error.message);
      toast({
        title: "Error fetching users",
        description: error.message || "Could not load user data.",
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoadingUsers(false);
    }
  };

  // --- NEW: useEffect to fetch users when component mounts or tab changes to Users ---
  useEffect(() => {
    if (tabIndex === tabMap.users) { // Fetch users only when 'Users' tab is active
      fetchUsers();
    }
  }, [tabIndex]); // Re-fetch when tab changes
  // ---------------------------------------------------------------------------------


  return (
    <Flex height="100vh" overflow="hidden">
      <DashboardSidebar
        role="admin"
        isOpen={isSidebarOpen}
        onClose={handleSidebarClose}
        onToggle={handleSidebarToggle}
      />

      <Flex direction="column" flex="1" overflowY="auto">
        <DashboardHeader
          userName="Admin"
          userRole="admin"
          onMenuToggle={handleSidebarToggle}
        />

        <Box p="6" flex="1">
          <Heading as="h1" size="xl" mb="6" color="gray.800">
            Admin Dashboard
          </Heading>

          <Tabs index={tabIndex} onChange={handleTabChange} variant="enclosed-colored" colorScheme="blue">
            <TabList>
              <Tab>Overview</Tab>
              <Tab>Users</Tab>
              <Tab>Fees Management</Tab>
              <Tab>Complaints</Tab>
            </TabList>

            <TabPanels>
              {/* Overview Tab Panel (remains mostly same) */}
              <TabPanel>
                <Heading as="h2" size="lg" mb="4">
                  Overview
                </Heading>
                <SimpleGrid columns={{ base: 1, md: 3 }} spacing="4">
                  <Stat p="5" shadow="md" borderWidth="1px" borderRadius="lg">
                    <StatLabel>Total Users</StatLabel>
                    <StatNumber>1,234</StatNumber> {/* FIX: Replace with actual count later */}
                    <StatHelpText>
                      <StatArrow type="increase" />
                      2.3% since last month
                    </StatHelpText>
                  </Stat>
                  <Stat p="5" shadow="md" borderWidth="1px" borderRadius="lg">
                    <StatLabel>Active Courses</StatLabel>
                    <StatNumber>45</StatNumber>
                    <StatHelpText>
                      <StatArrow type="increase" />
                      5 new this semester
                    </StatHelpText>
                  </Stat>
                  <Stat p="5" shadow="md" borderWidth="1px" borderRadius="lg">
                    <StatLabel>Pending Complaints</StatLabel>
                    <StatNumber>7</StatNumber>
                    <StatHelpText>
                      <StatArrow type="decrease" />
                      1 new today
                    </StatHelpText>
                  </Stat>
                </SimpleGrid>
              </TabPanel>

              {/* Users Tab Panel - MODIFIED */}
              <TabPanel id="users">
                <Heading as="h2" size="lg" mb="4">
                  Manage Users
                </Heading>
                <VStack spacing={4} align="stretch" mb={6}>
                  <FormControl id="userName">
                    <FormLabel>User Name</FormLabel>
                    <Input
                      placeholder="Enter user name"
                      value={newUser.name}
                      onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                    />
                  </FormControl>
                  <FormControl id="userEmail">
                    <FormLabel>User Email</FormLabel>
                    <Input
                      type="email"
                      placeholder="Enter user email"
                      value={newUser.email}
                      onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    />
                  </FormControl>
                  <FormControl id="userPassword"> {/* NEW: Password field for new user */}
                    <FormLabel>Password</FormLabel>
                    <Input
                      type="password"
                      placeholder="Enter password"
                      value={newUser.password}
                      onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    />
                  </FormControl>
                  <FormControl id="userRole">
                    <FormLabel>User Role</FormLabel>
                    <Select
                      value={newUser.role}
                      onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                      <option value="admin">Admin</option>
                    </Select>
                  </FormControl>
                  <Button leftIcon={<AddIcon />} colorScheme="blue" onClick={handleAddUser}>
                    Add New User
                  </Button>
                </VStack>

                {loadingUsers ? (
                  <Text>Loading users...</Text>
                ) : errorUsers ? (
                  <Text color="red.500">Error: {errorUsers}</Text>
                ) : (
                  <TableContainer borderWidth="1px" borderRadius="lg" shadow="md">
                    <Table variant="simple">
                      <Thead>
                        <Tr>
                          <Th>ID</Th>
                          <Th>Name</Th>
                          <Th>Email</Th>
                          <Th>Role</Th>
                          <Th>Actions</Th>
                        </Tr>
                      </Thead>
                      <Tbody>
                        {users.length === 0 ? (
                          <Tr>
                            <Td colSpan={5} textAlign="center">No users found.</Td>
                          </Tr>
                        ) : (
                          users.map((user) => ( // <-- NOW MAPPING OVER 'users' state!
                            <Tr key={user._id}> {/* Use user._id as key */}
                              <Td>{user._id.substring(0, 8)}...</Td> {/* Display truncated ID */}
                              <Td>{user.name}</Td>
                              <Td>{user.email}</Td>
                              <Td>{user.role}</Td>
                              <Td>
                                <HStack spacing={2}>
                                  <IconButton
                                    aria-label="Edit user"
                                    icon={<EditIcon />}
                                    size="sm"
                                    variant="ghost"
                                    colorScheme="blue"
                                    onClick={() => toast({ title: "Edit Clicked", description: `Editing ${user.name}`, status: "info" })}
                                  />
                                  <IconButton
                                    aria-label="Delete user"
                                    icon={<DeleteIcon />}
                                    size="sm"
                                    variant="ghost"
                                    colorScheme="red"
                                    onClick={() => toast({ title: "Delete Clicked", description: `Deleting ${user.name}`, status: "warning" })}
                                  />
                                </HStack>
                              </Td>
                            </Tr>
                          ))
                        )}
                      </Tbody>
                    </Table>
                  </TableContainer>
                )}
              </TabPanel>

              {/* Fees Management Tab Panel (remains same for now) */}
              <TabPanel id="fees">
                <Heading as="h2" size="lg" mb="4">
                  Fees Management
                </Heading>
                <TableContainer borderWidth="1px" borderRadius="lg" shadow="md">
                  <Table variant="simple">
                    <Thead>
                      <Tr>
                        <Th>ID</Th>
                        <Th>Student Name</Th>
                        <Th>Amount</Th>
                        <Th>Status</Th>
                        <Th>Actions</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {dummyFeeRecords.map((fee) => (
                        <Tr key={fee.id}>
                          <Td>{fee.id}</Td>
                          <Td>{fee.student}</Td>
                          <Td>PKR {fee.amount.toLocaleString()}</Td>
                          <Td>
                            <Badge colorScheme={fee.status === "Paid" ? "green" : "orange"}>
                              {fee.status}
                            </Badge>
                          </Td>
                          <Td>
                            <HStack spacing={2}>
                              <IconButton
                                aria-label="Edit fee"
                                icon={<EditIcon />}
                                size="sm"
                                variant="ghost"
                                colorScheme="blue"
                              />
                              <IconButton
                                aria-label="Mark as paid"
                                icon={<CheckCircleIcon />}
                                size="sm"
                                variant="ghost"
                                colorScheme="green"
                              />
                            </HStack>
                          </Td>
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                </TableContainer>
              </TabPanel>

              {/* Complaints Tab Panel (remains same for now) */}
              <TabPanel id="complaints">
                <Heading as="h2" size="lg" mb="4">
                  Complaints
                </Heading>
                <TableContainer borderWidth="1px" borderRadius="lg" shadow="md">
                  <Table variant="simple">
                    <Thead>
                      <Tr>
                        <Th>ID</Th>
                        <Th>Student Name</Th>
                        <Th>Type</Th>
                        <Th>Status</Th>
                        <Th>Actions</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {dummyComplaints.map((complaint) => (
                        <Tr key={complaint.id}>
                          <Td>{complaint.id}</Td>
                          <Td>{complaint.student}</Td>
                          <Td>{complaint.type}</Td>
                          <Td>
                            <Badge colorScheme={complaint.status === "Resolved" ? "green" : "red"}>
                              {complaint.status}
                            </Badge>
                          </Td>
                          <Td>
                            <HStack spacing={2}>
                              <IconButton
                                aria-label="View complaint"
                                icon={<InfoIcon />}
                                size="sm"
                                variant="ghost"
                                colorScheme="blue"
                              />
                              <Button size="sm" colorScheme="green" variant="outline">
                                Resolve
                              </Button>
                            </HStack>
                          </Td>
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                </TableContainer>
              </TabPanel>
            </TabPanels>
          </Tabs>
        </Box>
      </Flex>
    </Flex>
  );
}