// src/app/dashboard/teacher/grades/page.tsx
"use client";

import { useEffect, useState } from "react";
import {
  Box,
  Flex,
  Text,
  Heading,
  SimpleGrid,
  Select,
  Button,
  Spinner,
  Alert,
  AlertIcon,
  useToast,
  VStack,
  HStack,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Input,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  NumberIncrementStepper,
  NumberDecrementStepper,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";

// --- Custom Component Imports ---
import DashboardSidebar from "../../../../components/ui/dashboard-sidebar";
import { DashboardHeader } from "../../../../components/ui/dashboard-header";
// --- End Custom Component Imports ---

// UserType Interface (Centralize this if possible, e.g., in types/index.ts)
interface UserType {
  id: string;
  name: string;
  email: string;
  role: "student" | "teacher" | "admin";
  faculty?: string;
}

// Course/Class Interface (for teacher's assigned classes)
interface TeacherClass {
  id: string;
  name: string;
  code: string;
  students: StudentForGrading[];
}

// Student Interface for Grading - FIXED TYPE FOR currentGrade
interface StudentForGrading {
  id: string;
  name: string;
  rollNumber: string;
  currentGrade?: number | null; // Changed to allow null
}

// Grade Record Interface
interface GradeRecord {
  studentId: string;
  grade: number | null;
}

export default function TeacherGradesPage() {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [assignedClasses, setAssignedClasses] = useState<TeacherClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [currentStudents, setCurrentStudents] = useState<StudentForGrading[]>([]);
  const [grades, setGrades] = useState<{ [studentId: string]: number | null }>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const currentUser = localStorage.getItem("currentUser");
    if (!currentUser) {
      router.push("/auth/login");
      return;
    }

    const userData: UserType = JSON.parse(currentUser);
    if (userData.role !== "teacher") {
      router.push("/auth/login");
      return;
    }
    setUser(userData);

    const fetchTeacherClassesAndGrades = async () => {
      try {
        setLoading(true);
        setError(null);

        // --- MOCK DATA FOR DEMONSTRATION (REMOVE AFTER API INTEGRATION) ---
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const mockTeacherClasses: TeacherClass[] = [
          {
            id: "cls-webdev-101",
            name: "Web Development 101",
            code: "WD101",
            students: [
              { id: "std-001", name: "Ahmed Ali", rollNumber: "ST-2023-001", currentGrade: 85 },
              { id: "std-002", name: "Fatima Khan", rollNumber: "ST-2023-002", currentGrade: null }, // Explicitly null
              { id: "std-003", name: "Usman Raza", rollNumber: "ST-2023-003", currentGrade: 72 },
              { id: "std-004", name: "Aisha Bibi", rollNumber: "ST-2023-004", currentGrade: 91 },
              { id: "std-005", name: "Zainab Malik", rollNumber: "ST-2023-005" }, // undefined, will become null below
            ],
          },
          {
            id: "cls-dsa-201",
            name: "Data Structures & Algorithms",
            code: "DSA201",
            students: [
              { id: "std-006", name: "Bilal Tariq", rollNumber: "ST-2023-006", currentGrade: 78 },
              { id: "std-007", name: "Sana Akram", rollNumber: "ST-2023-007", currentGrade: null },
              { id: "std-008", name: "Hamza Iqbal", rollNumber: "ST-2023-008", currentGrade: 88 },
            ],
          },
        ];
        setAssignedClasses(mockTeacherClasses);

        if (mockTeacherClasses.length > 0) {
          const defaultClass = mockTeacherClasses[0];
          setSelectedClassId(defaultClass.id);
          setCurrentStudents(defaultClass.students);
          const initialGrades: { [studentId: string]: number | null } = {};
          defaultClass.students.forEach(s => {
            // Use nullish coalescing to set null if currentGrade is undefined or null
            initialGrades[s.id] = s.currentGrade ?? null;
          });
          setGrades(initialGrades);
        }
        // --- END MOCK DATA ---

      } catch (err: any) {
        setError(err.message || "Failed to load classes or grades.");
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    };

    if (userData) {
      fetchTeacherClassesAndGrades();
    }
  }, [router]);

  const handleClassChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const classId = event.target.value;
    setSelectedClassId(classId);
    const selectedClass = assignedClasses.find(cls => cls.id === classId);
    if (selectedClass) {
      setCurrentStudents(selectedClass.students);
      const initialGrades: { [studentId: string]: number | null } = {};
      selectedClass.students.forEach(s => {
        initialGrades[s.id] = s.currentGrade ?? null; // Use nullish coalescing here too
      });
      setGrades(initialGrades);
    } else {
      setCurrentStudents([]);
      setGrades({});
    }
  };

  const handleGradeChange = (studentId: string, valueAsString: string, valueAsNumber: number) => {
    if (!isNaN(valueAsNumber) && valueAsNumber >= 0 && valueAsNumber <= 100) {
      setGrades(prev => ({
        ...prev,
        [studentId]: valueAsNumber,
      }));
    } else if (valueAsString === "") {
        setGrades(prev => ({
            ...prev,
            [studentId]: null,
        }));
    }
  };

  const handleSubmitGrades = async () => {
    if (!selectedClassId || currentStudents.length === 0) {
      toast({
        title: "Missing Information.",
        description: "Please select a class and ensure there are students.",
        status: "warning",
        duration: 3000,
        isClosable: true,
        position: "top-right",
      });
      return;
    }

    setIsSaving(true);
    setError(null);

    const gradeRecords: GradeRecord[] = currentStudents.map(student => ({
      studentId: student.id,
      grade: grades[student.id],
    }));

    try {
      // --- MOCK DATA FOR DEMONSTRATION (REMOVE AFTER API INTEGRATION) ---
      await new Promise((resolve) => setTimeout(resolve, 1500));
      console.log("Submitting grades for class:", selectedClassId, "Records:", gradeRecords);

      setAssignedClasses(prevClasses => prevClasses.map(cls =>
        cls.id === selectedClassId
          ? {
              ...cls,
              students: cls.students.map(s => ({
                ...s,
                currentGrade: grades[s.id] ?? null, // Ensure currentGrade is number or null
              })),
            }
          : cls
      ));
      // --- END MOCK DATA ---

      toast({
        title: "Grades Saved.",
        description: "Grades for the selected class have been recorded successfully.",
        status: "success",
        duration: 4000,
        isClosable: true,
        position: "top-right",
      });
    } catch (err: any) {
      setError(err.message || "Failed to save grades.");
      toast({
        title: "Error.",
        description: err.message || "Failed to save grades. Please try again.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right",
      });
      console.error("Error submitting grades:", err);
    } finally {
      setIsSaving(false);
    }
  };


  if (!user || loading) {
    return (
      <Flex justify="center" align="center" minH="100vh" bg="gray.50">
        <Spinner size="xl" color="blue.500" />
      </Flex>
    );
  }

  if (error) {
    return (
      <Flex justify="center" align="center" minH="100vh" bg="gray.50">
        <Alert status="error" width="auto">
          <AlertIcon />
          {error}
        </Alert>
      </Flex>
    );
  }

  return (
    <Flex height="100vh" overflow="hidden">
      <DashboardSidebar
        role="teacher"
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      <Flex direction="column" flex="1" overflowY="auto">
        <DashboardHeader
          userName={user.name}
          userRole={user.role}
          userSpecialization={user.faculty}
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        />

        <Box p="6" flex="1">
          <Heading as="h1" size="xl" mb="6" color="gray.800">
            Manage Grades
          </Heading>
          <Text fontSize="lg" color="gray.600" mb="8">
            Enter and update grades for students in your assigned classes.
          </Text>

          <VStack spacing="6" align="stretch">
            <Box>
              <Text mb="2" fontWeight="semibold">Select Class:</Text>
              <Select
                placeholder="Select class"
                value={selectedClassId}
                onChange={handleClassChange}
                size="md"
                bg="white"
              >
                {assignedClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.code})
                  </option>
                ))}
              </Select>
            </Box>

            {selectedClassId && currentStudents.length > 0 ? (
              <Box shadow="md" borderWidth="1px" borderRadius="lg" bg="white" p="6">
                <Heading as="h2" size="md" mb="4">Grades for {assignedClasses.find(cls => cls.id === selectedClassId)?.name}</Heading>
                <TableContainer>
                  <Table variant="simple" size="md">
                    <Thead>
                      <Tr>
                        <Th>Roll Number</Th>
                        <Th>Student Name</Th>
                        <Th textAlign="center">Grade (0-100)</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {currentStudents.map((student) => (
                        <Tr key={student.id}>
                          <Td>{student.rollNumber}</Td>
                          <Td>{student.name}</Td>
                          <Td textAlign="center">
                            <NumberInput
                              value={grades[student.id] ?? ''} // Use nullish coalescing to display empty string if null
                              onChange={(valueAsString, valueAsNumber) => handleGradeChange(student.id, valueAsString, valueAsNumber)}
                              min={0}
                              max={100}
                              size="sm"
                              width="100px"
                            >
                              <NumberInputField />
                              <NumberInputStepper>
                                <NumberIncrementStepper />
                                <NumberDecrementStepper />
                              </NumberInputStepper>
                            </NumberInput>
                          </Td>
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                </TableContainer>

                <Flex justify="flex-end" mt="6">
                  <Button
                    colorScheme="blue"
                    size="lg"
                    leftIcon={<Save size={20} />}
                    onClick={handleSubmitGrades}
                    isLoading={isSaving}
                    loadingText="Saving"
                  >
                    Save Grades
                  </Button>
                </Flex>
              </Box>
            ) : (
              <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg" bg="white">
                <Text fontSize="md" color="gray.500" textAlign="center">
                  Please select a class to enter grades.
                </Text>
              </Box>
            )}
          </VStack>
        </Box>
      </Flex>
    </Flex>
  );
}