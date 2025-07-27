
'use server';

import { z } from 'zod';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

const RegistrationRequestSchema = z.object({
  name: z.string().min(2, { message: 'Le nom est requis.' }),
  phone: z.string().min(10, { message: 'Le numéro de téléphone est requis.' }),
  businessType: z.string().min(2, { message: 'Le type de commerce est requis.' }),
});

export type State = {
  errors?: {
    name?: string[];
    phone?: string[];
    businessType?: string[];
  };
  message?: string | null;
  success?: boolean;
};

export async function createRegistrationRequest(prevState: State, formData: FormData) {
  const validatedFields = RegistrationRequestSchema.safeParse({
    name: formData.get('name'),
    phone: formData.get('phone'),
    businessType: formData.get('businessType'),
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Erreur de validation. Veuillez vérifier les champs.',
      success: false,
    };
  }

  const { name, phone, businessType } = validatedFields.data;

  try {
    const requestsCollection = collection(db, 'registrationRequests');
    await addDoc(requestsCollection, {
      name,
      phone,
      businessType,
      submittedAt: serverTimestamp(),
      status: 'pending',
    });
    
    revalidatePath('/');

    return {
      message: 'Votre demande a été envoyée avec succès ! Nous vous contacterons bientôt.',
      success: true,
    };
  } catch (error) {
    console.error('Error creating registration request:', error);
    return {
      message: "Une erreur est survenue lors de l'envoi de votre demande.",
      success: false,
    };
  }
}
