import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { signToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, name, role } = body;

    console.log('Registration attempt:', { email, name, role });

    if (!email || !password) {
      console.log('Missing email or password');
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      console.log('Invalid email format');
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      console.log('User already exists:', email);
      return NextResponse.json({ error: 'User already exists' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    console.log('Password hashed successfully');

    // First create the user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name: name || null,
        role: role || 'CUSTOMER',
      },
    });
    console.log('User created:', user.id);

    // Then create stamp card for customers if needed
    if (role !== 'OWNER') {
      try {
        await prisma.stampCard.create({
          data: {
            userId: user.id,
            currentStamps: 0,
            maxStamps: 10
          }
        });
        console.log('Stamp card created for user:', user.id);
      } catch (stampError) {
        console.error('Error creating stamp card:', stampError);
        // Don't fail registration if stamp card creation fails
      }
    }

    const token = signToken({ id: user.id, email: user.email, role: user.role });
    console.log('Token generated');

    try {
      const cookieStore = await cookies();
      cookieStore.set('token', token, { httpOnly: true, path: '/', secure: false });
      console.log('Cookie set');
    } catch (cookieError) {
      console.error('Error setting cookie:', cookieError);
      // Don't fail registration if cookie setting fails
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({
      error: 'Something went wrong',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 });
  }
}
