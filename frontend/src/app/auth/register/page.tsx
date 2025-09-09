// D:\ICT_Final\EduTrack\frontend\src\app\auth\register\page.tsx
"use client"; // Client component

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

// Chakra UI Components import karein
import {
  Box, Flex, Button, FormControl, FormLabel, Input, VStack,
  Heading, Text, useToast, InputGroup, InputRightElement,
  Alert, AlertIcon, AlertDescription, Center, Spinner, Select // Select for Role
} from "@chakra-ui/react";

// Icons from lucide-react
import { GraduationCap, Eye, EyeOff } from "lucide-react";
import axios from "axios";

const technologies = [
  "Computer Science",
  "Information Technology",
  "Software Engineering",
  "Data Science",
  "Cybersecurity",
  "Cloud Computing",
  "Artifical Intelligence"
];

const faculties = [
  "Programming Fundamentals",
  "ICT",
  "Linear Algebra",
  "Programming Lab",
  "Islamiat",
  "English",
  "ICT Lab",
  "Functional Maths",
];

export default function RegisterPage() {
  const router = useRouter();
  const toast = useToast(); // For Chakra UI toasts
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "", // Default empty to force selection
    technology: "",
    faculty: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  // No separate successMessage state needed, use toast for success

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(""); // Clear previous errors

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      toast({
        title: "Registration Failed",
        description: "Passwords do not match.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right"
      });
      setIsLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters.");
      toast({
        title: "Registration Failed",
        description: "Password must be at least 6 characters.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right"
      });
      setIsLoading(false);
      return;
    }

    if (!formData.role) { // Role validation
        setError("Please select a role.");
        toast({
            title: "Registration Failed",
            description: "Please select your role (Student, Teacher, Admin).",
            status: "error",
            duration: 5000,
            isClosable: true,
            position: "top-right"
        });
        setIsLoading(false);
        return;
    }

    if (formData.role === "student" && !formData.technology) {
      setError("Please select a technology.");
      toast({
        title: "Registration Failed",
        description: "Please select a technology.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right"
      });
      setIsLoading(false);
      return;
    }

    if (formData.role === "teacher" && !formData.faculty) {
      setError("Please select a faculty/subject.");
      toast({
        title: "Registration Failed",
        description: "Please select a faculty/subject.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right"
      });
      setIsLoading(false);
      return;
    }

    try {
      const userData = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        ...(formData.role === "student" && { technology: formData.technology }),
        ...(formData.role === "teacher" && { faculty: formData.faculty }),
      };

      const API_URL = 'http://localhost:5000/api/auth/register'; // Backend API URL

      const response = await axios.post(API_URL, userData);

      toast({
        title: "Registration Successful",
        description: "You can now log in with your credentials.",
        status: "success",
        duration: 3000, // Shorter duration for success
        isClosable: true,
        position: "top-right"
      });
      console.log("Registration Success:", response.data);

      // Set a small delay before redirecting to show success message
      setTimeout(() => {
        router.push('/auth/login'); // Login page par redirect karein
      }, 2000); // 2 second ka delay

    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response) {
        const errorMessage = err.response.data.message || "Registration failed. Please try again.";
        setError(errorMessage);
        console.error("Backend Error:", err.response.data);
      } else {
        const errorMessage = "Registration failed. Please check your network connection.";
        setError(errorMessage);
        console.error("Registration Error:", err);
      }
      toast({
        title: "Registration Failed",
        description: error || "Please try again.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Flex
      minH="100vh"
      bgGradient="linear(to-br, blue.50, indigo.100)"
      align="center"
      justify="center"
      p={4}
    >
      <Box
        w="full"
        maxW="md"
        bg="white"
        rounded="lg"
        shadow="xl" // Replaced 'shadow="xl"' from previous Card to 'shadow="xl"' for Box
        p={8}
      >
        <VStack spacing={4} mb={6} textAlign="center">
          <Center>
            <GraduationCap size={48} color="blue.600" />
          </Center>
          <Heading as="h2" size="xl">Create Account</Heading>
          <Text color="gray.600">Join EduTrack today!</Text>
        </VStack>

        <form onSubmit={handleSubmit}>
          <VStack spacing={4}>
            {error && (
              <Alert status="error"> {/* Changed variant="destructive" to status="error" for Chakra UI */}
                <AlertIcon />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {/* No separate success message box, toast will handle it */}

            <FormControl id="name">
              <FormLabel>Full Name</FormLabel>
              <Input
                type="text"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                required
              />
            </FormControl>

            <FormControl id="email">
              <FormLabel>Email</FormLabel>
              <Input
                type="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                required
              />
            </FormControl>

            <FormControl id="role">
              <FormLabel>Register As</FormLabel>
              <Select
                value={formData.role}
                placeholder="Select your role"
                onChange={(e) => setFormData((prev) => ({ ...prev, role: e.target.value }))}
                required
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Administrator</option>
              </Select>
            </FormControl>

            {formData.role === "student" && (
              <FormControl id="technology">
                <FormLabel>Technology</FormLabel>
                <Select
                  value={formData.technology}
                  placeholder="Select your technology"
                  onChange={(e) => setFormData((prev) => ({ ...prev, technology: e.target.value }))}
                  required
                >
                  {technologies.map((tech) => (
                    <option key={tech} value={tech}>
                      {tech}
                    </option>
                  ))}
                </Select>
              </FormControl>
            )}

            {formData.role === "teacher" && (
              <FormControl id="faculty">
                <FormLabel>Faculty/Subject</FormLabel>
                <Select
                  value={formData.faculty}
                  placeholder="Select your faculty/subject"
                  onChange={(e) => setFormData((prev) => ({ ...prev, faculty: e.target.value }))}
                  required
                >
                  {faculties.map((faculty) => (
                    <option key={faculty} value={faculty}>
                      {faculty}
                    </option>
                  ))}
                </Select>
              </FormControl>
            )}

            <FormControl id="password">
              <FormLabel>Password</FormLabel>
              <InputGroup>
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  value={formData.password}
                  onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                  required
                />
                <InputRightElement width="4.5rem">
                  <Button
                    h="1.75rem" size="sm" onClick={() => setShowPassword(!showPassword)} variant="ghost"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </Button>
                </InputRightElement>
              </InputGroup>
            </FormControl>

            <FormControl id="confirmPassword">
              <FormLabel>Confirm Password</FormLabel>
              <InputGroup>
                <Input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                  required
                />
                <InputRightElement width="4.5rem">
                  <Button
                    h="1.75rem" size="sm" onClick={() => setShowConfirmPassword(!showConfirmPassword)} variant="ghost"
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </Button>
                </InputRightElement>
              </InputGroup>
            </FormControl>

            <Button type="submit" colorScheme="blue" isLoading={isLoading} loadingText="Creating Account..." w="full">
              Create Account
            </Button>
          </VStack>
        </form>

        <Text mt={6} textAlign="center" fontSize="sm" color="gray.600">
          Already have an account?{" "}
          <Link href="/auth/login" passHref>
            <Text as="span" color="blue.600" _hover={{ textDecoration: "underline" }} cursor="pointer">
              Sign in here
            </Text>
          </Link>
        </Text>
      </Box>
    </Flex>
  );
}