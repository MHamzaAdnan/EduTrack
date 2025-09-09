// src/components/modals/teacher/edit-profile-modal.tsx
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Button,
  FormControl,
  FormLabel,
  Input,
  VStack,
  Textarea,
  FormErrorMessage,
  useToast,
} from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";

// UserType Interface (Ensure this is consistent across your app, perhaps from a central types file)
interface UserType {
  id: string;
  name: string;
  email: string;
  role: "student" | "teacher" | "admin";
  faculty?: string;
  experience?: string;
  qualifications?: string[];
  phone?: string;
  address?: string;
  imageUrl?: string;
}

// Zod schema for validation
const formSchema = z.object({
  name: z.string().min(1, { message: "Name is required." }),
  email: z.string().email({ message: "Invalid email address." }),
  faculty: z.string().optional(),
  experience: z.string().optional(),
  qualifications: z.string().optional(), // Store as comma-separated string for simplicity
  phone: z.string().optional(),
  address: z.string().optional(),
  imageUrl: z.string().url({ message: "Invalid image URL." }).optional().or(z.literal('')),
});

type ProfileFormValues = z.infer<typeof formSchema>;

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserType;
  onSave: (updatedData: UserType) => Promise<void>; // Prop to handle saving
}

export function EditProfileModal({ isOpen, onClose, currentUser, onSave }: EditProfileModalProps) {
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: currentUser.name,
      email: currentUser.email,
      faculty: currentUser.faculty || "",
      experience: currentUser.experience || "",
      qualifications: currentUser.qualifications?.join(", ") || "", // Join array to string for input
      phone: currentUser.phone || "",
      address: currentUser.address || "",
      imageUrl: currentUser.imageUrl || "",
    },
  });

  // Reset form values when modal opens or currentUser changes
  useEffect(() => {
    reset({
      name: currentUser.name,
      email: currentUser.email,
      faculty: currentUser.faculty || "",
      experience: currentUser.experience || "",
      qualifications: currentUser.qualifications?.join(", ") || "",
      phone: currentUser.phone || "",
      address: currentUser.address || "",
      imageUrl: currentUser.imageUrl || "",
    });
  }, [currentUser, reset, isOpen]);

  const onSubmit = async (values: ProfileFormValues) => {
    setIsSubmitting(true);
    try {
      const updatedData: UserType = {
        ...currentUser, // Keep existing ID, role etc.
        name: values.name,
        email: values.email,
        faculty: values.faculty || undefined, // Set to undefined if empty
        experience: values.experience || undefined,
        qualifications: values.qualifications
          ? values.qualifications.split(",").map(q => q.trim()).filter(q => q.length > 0)
          : undefined, // Split string back to array
        phone: values.phone || undefined,
        address: values.address || undefined,
        imageUrl: values.imageUrl || undefined,
      };

      await onSave(updatedData); // Call the onSave prop
      toast({
        title: "Profile Updated.",
        description: "Your profile information has been successfully updated.",
        status: "success",
        duration: 4000,
        isClosable: true,
        position: "top-right",
      });
      onClose(); // Close modal on success
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast({
        title: "Update Failed.",
        description: error.message || "Failed to update profile. Please try again.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Edit Profile</ModalHeader>
        <ModalCloseButton />
        <ModalBody pb={6}>
          <VStack spacing={4} as="form">
            <FormControl isInvalid={!!errors.name}>
              <FormLabel>Full Name</FormLabel>
              <Input {...register("name")} placeholder="Your Full Name" />
              <FormErrorMessage>{errors.name && errors.name.message}</FormErrorMessage>
            </FormControl>

            <FormControl isInvalid={!!errors.email}>
              <FormLabel>Email Address</FormLabel>
              <Input type="email" {...register("email")} placeholder="Your Email" />
              <FormErrorMessage>{errors.email && errors.email.message}</FormErrorMessage>
            </FormControl>

            <FormControl isInvalid={!!errors.faculty}>
              <FormLabel>Faculty / Department</FormLabel>
              <Input {...register("faculty")} placeholder="e.g., Computer Science" />
              <FormErrorMessage>{errors.faculty && errors.faculty.message}</FormErrorMessage>
            </FormControl>

            <FormControl isInvalid={!!errors.experience}>
              <FormLabel>Experience (e.g., 10 years)</FormLabel>
              <Input {...register("experience")} placeholder="e.g., 5 years" />
              <FormErrorMessage>{errors.experience && errors.experience.message}</FormErrorMessage>
            </FormControl>

            <FormControl isInvalid={!!errors.qualifications}>
              <FormLabel>Qualifications (Comma-separated)</FormLabel>
              <Textarea
                {...register("qualifications")}
                placeholder="e.g., PhD (AI), MSc (CS), BSc (SE)"
              />
              <FormErrorMessage>{errors.qualifications && errors.qualifications.message}</FormErrorMessage>
            </FormControl>

            <FormControl isInvalid={!!errors.phone}>
              <FormLabel>Phone Number</FormLabel>
              <Input {...register("phone")} placeholder="e.g., +92 3XX XXXXXXX" />
              <FormErrorMessage>{errors.phone && errors.phone.message}</FormErrorMessage>
            </FormControl>

            <FormControl isInvalid={!!errors.address}>
              <FormLabel>Address</FormLabel>
              <Textarea {...register("address")} placeholder="Your residential address" />
              <FormErrorMessage>{errors.address && errors.address.message}</FormErrorMessage>
            </FormControl>

            <FormControl isInvalid={!!errors.imageUrl}>
              <FormLabel>Profile Image URL</FormLabel>
              <Input {...register("imageUrl")} placeholder="e.g., https://example.com/your-image.jpg" />
              <FormErrorMessage>{errors.imageUrl && errors.imageUrl.message}</FormErrorMessage>
            </FormControl>
          </VStack>
        </ModalBody>

        <ModalFooter>
          <Button colorScheme="blue" mr={3} onClick={handleSubmit(onSubmit)} isLoading={isSubmitting}>
            Save Changes
          </Button>
          <Button variant="ghost" onClick={onClose} isDisabled={isSubmitting}>
            Cancel
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}