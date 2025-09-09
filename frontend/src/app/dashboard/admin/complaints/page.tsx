// frontend/src/app/dashboard/admin/complaints/page.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Flex,
  Text,
  Input,
  Button,
  Badge,
  Select,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  FormControl,
  FormLabel,
  Textarea,
  Stack,
  HStack,
  VStack,
  useToast, // Added for notifications
  Spinner, // Added for loading state
} from "@chakra-ui/react";
import {
  MessageSquare,
  Search,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Eye,
} from "lucide-react";

import DashboardSidebar from "@/components/ui/dashboard-sidebar";
import { DashboardHeader } from "@/components/ui/dashboard-header";

// Define an interface for a Complaint (good practice for type safety)
interface Complaint {
  id: string; // Assuming ID is a string (UUID from backend)
  title: string;
  description: string;
  category: string;
  priority: "low" | "medium" | "high" | "urgent"; // Enforce specific priority values
  status: "open" | "in-progress" | "resolved" | "closed"; // Enforce specific status values
  submittedBy: string;
  submittedDate: string; // ISO string or YYYY-MM-DD
  assignedTo: string;
  response: string;
  lastUpdated: string; // For tracking last modification
}

// Base URL for your API - **IMPORTANT: Replace with your actual backend API URL**
const API_BASE_URL = "http://localhost:3001/api"; // Example: If your backend runs on port 3001

const categoryOptions = [
  "All Categories",
  "Academic",
  "Technical",
  "Facilities",
  "Financial",
  "Administrative",
];
const statusOptions = ["All Status", "open", "in-progress", "resolved", "closed"];
const priorityOptions = ["All Priority", "low", "medium", "high", "urgent"];

export default function ComplaintsPage() {
  const router = useRouter();
  const toast = useToast(); // Initialize toast
  const [user, setUser] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [selectedPriority, setSelectedPriority] = useState("All Priority");
  const [complaints, setComplaints] = useState<Complaint[]>([]); // Initialize as empty array, data will come from API
  const [filteredComplaints, setFilteredComplaints] = useState<Complaint[]>([]); // State to hold filtered results
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null); // Type selected complaint
  const { isOpen: isViewDialogOpen, onOpen: onViewDialogOpen, onClose: onViewDialogClose } = useDisclosure();
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(true); // Loading state for fetching complaints
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false); // State for status update button
  const [isSavingResponse, setIsSavingResponse] = useState(false); // State for response save button

  // Function to fetch complaints from the API
  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token"); // Get token from localStorage
      const response = await fetch(`${API_BASE_URL}/admin/complaints`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "", // Include authorization header
        },
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          router.push("/auth/login");
          toast({
            title: "Unauthorized.",
            description: "Your session has expired or you lack permission. Please log in again.",
            status: "error",
            duration: 5000,
            isClosable: true,
            position: "top-right",
          });
          return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: Complaint[] = await response.json();
      setComplaints(data); // Set the fetched complaints
    } catch (error: any) {
      console.error("Failed to fetch complaints:", error);
      toast({
        title: "Error loading complaints.",
        description: error.message || "Could not fetch complaints data.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right",
      });
    } finally {
      setLoading(false);
    }
  }, [router, toast]);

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
          position: "top-right",
        });
        router.push("/auth/login");
        return;
      }
      setUser(userData);
      fetchComplaints(); // Fetch complaints when component mounts and user is confirmed
    } catch (e) {
      console.error("Failed to parse user data from localStorage", e);
      router.push("/auth/login");
    }
  }, [router, toast, fetchComplaints]); // Add fetchComplaints to dependencies

  // Apply filters whenever complaints data or filter criteria change
  useEffect(() => {
    const results = complaints.filter((complaint) => {
      const matchesSearch =
        complaint.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complaint.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complaint.submittedBy.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === "All Categories" || complaint.category === selectedCategory;
      const matchesStatus = selectedStatus === "All Status" || complaint.status === selectedStatus;
      const matchesPriority = selectedPriority === "All Priority" || complaint.priority === selectedPriority;
      return matchesSearch && matchesCategory && matchesStatus && matchesPriority;
    });
    setFilteredComplaints(results);
  }, [complaints, searchTerm, selectedCategory, selectedStatus, selectedPriority]);


  const getStatusBadge = (status: Complaint['status']) => {
    switch (status) {
      case "open":
        return (
          <Badge colorScheme="red" display="flex" alignItems="center" gap="1">
            <AlertTriangle size={12} /> Open
          </Badge>
        );
      case "in-progress":
        return (
          <Badge colorScheme="yellow" display="flex" alignItems="center" gap="1">
            <Clock size={12} /> In Progress
          </Badge>
        );
      case "resolved":
        return (
          <Badge colorScheme="green" display="flex" alignItems="center" gap="1">
            <CheckCircle size={12} /> Resolved
          </Badge>
        );
      case "closed":
        return (
          <Badge colorScheme="gray" display="flex" alignItems="center" gap="1">
            <XCircle size={12} /> Closed
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getPriorityBadge = (priority: Complaint['priority']) => {
    switch (priority) {
      case "urgent":
        return <Badge colorScheme="red">Urgent</Badge>;
      case "high":
        return <Badge colorScheme="orange">High</Badge>;
      case "medium":
        return <Badge colorScheme="blue">Medium</Badge>;
      case "low":
        return <Badge colorScheme="gray">Low</Badge>;
      default:
        return <Badge>{priority}</Badge>;
    }
  };

  const handleViewComplaint = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    setResponse(complaint.response || ""); // Initialize response field with existing response
    onViewDialogOpen();
  };

  const handleUpdateStatus = async (newStatus: Complaint['status']) => {
    if (!selectedComplaint) return;

    setIsUpdatingStatus(true);
    try {
      const token = localStorage.getItem("token");
      const updatedComplaint = {
        ...selectedComplaint,
        status: newStatus,
        lastUpdated: new Date().toISOString().split("T")[0],
      };

      const response = await fetch(`${API_BASE_URL}/admin/complaints/${selectedComplaint.id}/status`, {
        method: "PUT", // Or PATCH
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      // Update local state to reflect the change
      setComplaints((prev) =>
        prev.map((c) => (c.id === selectedComplaint.id ? updatedComplaint : c))
      );
      setSelectedComplaint(updatedComplaint); // Update selected complaint in modal
      toast({
        title: "Status Updated.",
        description: `Complaint #${selectedComplaint.id} status changed to ${newStatus}.`,
        status: "success",
        duration: 3000,
        isClosable: true,
        position: "top-right",
      });
    } catch (error: any) {
      console.error("Failed to update status:", error);
      toast({
        title: "Status Update Failed.",
        description: error.message || "Could not update complaint status. Please try again.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right",
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleSaveResponse = async () => {
    if (!selectedComplaint) return;

    setIsSavingResponse(true);
    try {
      const token = localStorage.getItem("token");
      const updatedComplaint = {
        ...selectedComplaint,
        response: response,
        lastUpdated: new Date().toISOString().split("T")[0],
      };

      const apiEndpoint = `${API_BASE_URL}/admin/complaints/${selectedComplaint.id}/response`;
      const responseApi = await fetch(apiEndpoint, {
        method: "PUT", // Or PATCH
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify({ response: response }),
      });

      if (!responseApi.ok) {
        const errorData = await responseApi.json();
        throw new Error(errorData.message || `HTTP error! status: ${responseApi.status}`);
      }

      // Update local state
      setComplaints((prev) =>
        prev.map((c) => (c.id === selectedComplaint.id ? updatedComplaint : c))
      );
      setSelectedComplaint(updatedComplaint); // Update selected complaint in modal
      toast({
        title: "Response Saved.",
        description: "Complaint response has been saved successfully.",
        status: "success",
        duration: 3000,
        isClosable: true,
        position: "top-right",
      });
    } catch (error: any) {
      console.error("Failed to save response:", error);
      toast({
        title: "Save Response Failed.",
        description: error.message || "Could not save response. Please try again.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right",
      });
    } finally {
      setIsSavingResponse(false);
    }
  };

  const getComplaintStats = () => {
    const total = complaints.length;
    const open = complaints.filter((c) => c.status === "open").length;
    const inProgress = complaints.filter((c) => c.status === "in-progress").length;
    const resolved = complaints.filter((c) => c.status === "resolved").length;

    return { total, open, inProgress, resolved };
  };

  const stats = getComplaintStats();

  if (!user || loading) {
    return (
      <Flex minH="100vh" align="center" justify="center">
        <Spinner size="xl" color="blue.500" />
        <Text ml="4">Loading complaints...</Text>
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
        <DashboardHeader userName={user.name} userRole={user.role} onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />

        <Box as="main" flex="1" p="6">
          <Box mb="6">
            <Text fontSize="3xl" fontWeight="bold" color="gray.900" mb="2">
              Complaint Management
            </Text>
            <Text color="gray.600">Track and resolve student and staff complaints</Text>
          </Box>

          {/* Stats Cards */}
          <SimpleGrid columns={{ base: 1, md: 4 }} spacing="6" mb="8">
            <Stat p="4" borderWidth="1px" borderRadius="lg" bg="white">
              <Flex justifyContent="space-between" mb="2">
                <StatLabel fontSize="sm" fontWeight="medium">
                  Total Complaints
                </StatLabel>
                <MessageSquare size={16} color="gray.400" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.total}
              </StatNumber>
            </Stat>

            <Stat p="4" borderWidth="1px" borderRadius="lg" bg="white">
              <Flex justifyContent="space-between" mb="2">
                <StatLabel fontSize="sm" fontWeight="medium">
                  Open
                </StatLabel>
                <AlertTriangle size={16} color="red.600" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold" color="red.600">
                {stats.open}
              </StatNumber>
              <StatHelpText fontSize="xs" color="muted.foreground">
                Needs attention
              </StatHelpText>
            </Stat>

            <Stat p="4" borderWidth="1px" borderRadius="lg" bg="white">
              <Flex justifyContent="space-between" mb="2">
                <StatLabel fontSize="sm" fontWeight="medium">
                  In Progress
                </StatLabel>
                <Clock size={16} color="yellow.600" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold" color="yellow.600">
                {stats.inProgress}
              </StatNumber>
              <StatHelpText fontSize="xs" color="muted.foreground">
                Being worked on
              </StatHelpText>
            </Stat>

            <Stat p="4" borderWidth="1px" borderRadius="lg" bg="white">
              <Flex justifyContent="space-between" mb="2">
                <StatLabel fontSize="sm" fontWeight="medium">
                  Resolved
                </StatLabel>
                <CheckCircle size={16} color="green.600" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold" color="green.600">
                {stats.resolved}
              </StatNumber>
              <StatHelpText fontSize="xs" color="muted.foreground">
                {stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0}% resolution rate
              </StatHelpText>
            </Stat>
          </SimpleGrid>

          {/* Filters */}
          <Box p="6" borderWidth="1px" borderRadius="lg" bg="white" mb="6">
            <Text fontSize="lg" fontWeight="semibold" mb="4">
              Filters
            </Text>
            <Flex direction={{ base: "column", md: "row" }} gap="4">
              <Box flex="1" position="relative">
                <Input
                  placeholder="Search complaints..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  pl="10"
                />
                <Search
                  size={16}
                  color="gray.400"
                  style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }}
                />
              </Box>
              <Select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} w={{ base: "full", md: "48" }}>
                {categoryOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
              <Select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} w={{ base: "full", md: "40" }}>
                {statusOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
              <Select value={selectedPriority} onChange={(e) => setSelectedPriority(e.target.value)} w={{ base: "full", md: "40" }}>
                {priorityOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </Flex>
          </Box>

          {/* Complaints Table */}
          <Box p="6" borderWidth="1px" borderRadius="lg" bg="white">
            <Text fontSize="lg" fontWeight="semibold">
              Complaints
            </Text>
            <Text fontSize="sm" color="gray.600" mb="4">
              Showing {filteredComplaints.length} of {complaints.length} complaints
            </Text>
            <Box overflowX="auto">
              <table width="100%">
                <thead>
                  <tr>
                    <Th>Title</Th>
                    <Th>Category</Th>
                    <Th>Priority</Th>
                    <Th>Status</Th>
                    <Th>Submitted By</Th>
                    <Th>Date</Th>
                    <Th>Assigned To</Th>
                    <Th>Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {filteredComplaints.map((complaint) => (
                    <tr key={complaint.id}>
                      <Td>
                        <Text fontWeight="medium">{complaint.title}</Text>
                        <Text fontSize="sm" color="gray.600" noOfLines={1} maxW="xs">
                          {complaint.description}
                        </Text>
                      </Td>
                      <Td>
                        <Badge variant="outline">{complaint.category}</Badge>
                      </Td>
                      <Td>{getPriorityBadge(complaint.priority)}</Td>
                      <Td>{getStatusBadge(complaint.status)}</Td>
                      <Td fontSize="sm">{complaint.submittedBy}</Td>
                      <Td fontSize="sm" color="gray.600">
                        {complaint.submittedDate}
                      </Td>
                      <Td fontSize="sm">{complaint.assignedTo}</Td>
                      <Td>
                        <Button size="sm" variant="outline" onClick={() => handleViewComplaint(complaint)}>
                          <Eye size={16} style={{ marginRight: "4px" }} /> View
                        </Button>
                      </Td>
                    </tr>
                  ))}
                  {filteredComplaints.length === 0 && !loading && (
                    <tr>
                      <Td colSpan={8} textAlign="center" py={4}>
                        No complaints found matching your criteria.
                      </Td>
                    </tr>
                  )}
                </tbody>
              </table>
            </Box>
          </Box>

          {/* View Complaint Dialog (Modal in Chakra UI) */}
          <Modal isOpen={isViewDialogOpen} onClose={onViewDialogClose} size="xl">
            <ModalOverlay />
            <ModalContent>
              <ModalHeader>Complaint Details</ModalHeader>
              <ModalCloseButton />
              <ModalBody>
                {selectedComplaint && (
                  <VStack spacing="4" align="stretch">
                    <SimpleGrid columns={2} spacing="4">
                      <Box>
                        <FormLabel fontSize="sm" fontWeight="medium">Title</FormLabel>
                        <Text fontSize="sm">{selectedComplaint.title}</Text>
                      </Box>
                      <Box>
                        <FormLabel fontSize="sm" fontWeight="medium">Category</FormLabel>
                        <Text fontSize="sm">{selectedComplaint.category}</Text>
                      </Box>
                      <Box>
                        <FormLabel fontSize="sm" fontWeight="medium">Priority</FormLabel>
                        {getPriorityBadge(selectedComplaint.priority)}
                      </Box>
                      <Box>
                        <FormLabel fontSize="sm" fontWeight="medium">Status</FormLabel>
                        {getStatusBadge(selectedComplaint.status)}
                      </Box>
                      <Box>
                        <FormLabel fontSize="sm" fontWeight="medium">Submitted By</FormLabel>
                        <Text fontSize="sm">{selectedComplaint.submittedBy}</Text>
                      </Box>
                      <Box>
                        <FormLabel fontSize="sm" fontWeight="medium">Submitted Date</FormLabel>
                        <Text fontSize="sm">{selectedComplaint.submittedDate}</Text>
                      </Box>
                      <Box>
                        <FormLabel fontSize="sm" fontWeight="medium">Assigned To</FormLabel>
                        <Text fontSize="sm">{selectedComplaint.assignedTo}</Text>
                      </Box>
                      <Box>
                        <FormLabel fontSize="sm" fontWeight="medium">Last Updated</FormLabel>
                        <Text fontSize="sm">{selectedComplaint.lastUpdated}</Text>
                      </Box>
                    </SimpleGrid>

                    <Box>
                      <FormLabel fontSize="sm" fontWeight="medium">Description</FormLabel>
                      <Text fontSize="sm" p="3" bg="gray.50" borderRadius="md">
                        {selectedComplaint.description}
                      </Text>
                    </Box>

                    <Box>
                      <FormLabel fontSize="sm" fontWeight="medium">Update Status</FormLabel>
                      <HStack spacing="2" mt="2">
                        <Button
                          size="sm"
                          variant={selectedComplaint.status === "open" ? "solid" : "outline"}
                          colorScheme={selectedComplaint.status === "open" ? "blue" : "gray"}
                          onClick={() => handleUpdateStatus("open")}
                          isLoading={isUpdatingStatus}
                          disabled={isUpdatingStatus}
                        >
                          Open
                        </Button>
                        <Button
                          size="sm"
                          variant={selectedComplaint.status === "in-progress" ? "solid" : "outline"}
                          colorScheme={selectedComplaint.status === "in-progress" ? "blue" : "gray"}
                          onClick={() => handleUpdateStatus("in-progress")}
                          isLoading={isUpdatingStatus}
                          disabled={isUpdatingStatus}
                        >
                          In Progress
                        </Button>
                        <Button
                          size="sm"
                          variant={selectedComplaint.status === "resolved" ? "solid" : "outline"}
                          colorScheme={selectedComplaint.status === "resolved" ? "blue" : "gray"}
                          onClick={() => handleUpdateStatus("resolved")}
                          isLoading={isUpdatingStatus}
                          disabled={isUpdatingStatus}
                        >
                          Resolved
                        </Button>
                        <Button
                          size="sm"
                          variant={selectedComplaint.status === "closed" ? "solid" : "outline"}
                          colorScheme={selectedComplaint.status === "closed" ? "blue" : "gray"}
                          onClick={() => handleUpdateStatus("closed")}
                          isLoading={isUpdatingStatus}
                          disabled={isUpdatingStatus}
                        >
                          Closed
                        </Button>
                      </HStack>
                    </Box>

                    <FormControl>
                      <FormLabel htmlFor="response" fontSize="sm" fontWeight="medium">
                        Response
                      </FormLabel>
                      <Textarea
                        id="response"
                        value={response}
                        onChange={(e) => setResponse(e.target.value)}
                        placeholder="Enter your response to this complaint..."
                        mt="1"
                        rows={4}
                      />
                    </FormControl>
                  </VStack>
                )}
              </ModalBody>

              <ModalFooter>
                <Button onClick={handleSaveResponse} colorScheme="blue" isLoading={isSavingResponse} disabled={isSavingResponse}>
                  Save Response
                </Button>
              </ModalFooter>
            </ModalContent>
          </Modal>
        </Box>
      </Flex>
    </Flex>
  );
}

// Helper components for the table to mimic Shadcn's table styling
const Th = (props: any) => <Box as="th" p="4" textAlign="left" fontWeight="medium" borderBottom="1px solid" borderColor="gray.200" {...props} />;
const Td = (props: any) => <Box as="td" p="4" borderBottom="1px solid" borderColor="gray.100" _hover={{ bg: "gray.50" }} {...props} />;